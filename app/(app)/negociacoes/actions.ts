"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { carregarDados, usuarioAtual } from "@/lib/dados";
import { supabaseServer } from "@/lib/supabase/server";
import { cotar } from "@/lib/engine/cotar";
import type { Entrada, Resultado } from "@/lib/engine/types";
import { ETAPAS, hojeSP, parseDinheiro, soDigitos, UFS } from "@/lib/format";

export type EstadoForm = { erros?: Record<string, string>; erro?: string } | null;

function lerNegociacao(fd: FormData) {
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const v = {
    cliente_nome: g("cliente_nome"), cliente_celular: soDigitos(g("cliente_celular")), cliente_email: g("cliente_email") || null,
    placa: g("placa").toUpperCase().replace(/[^A-Z0-9]/g, "") || null, tipo: g("tipo"), marca: g("marca"), modelo: g("modelo"),
    ano_modelo: g("ano_modelo") ? Number(g("ano_modelo")) : null, valor_fipe_centavos: parseDinheiro(g("valor_fipe")),
    uf: g("uf").toUpperCase() || null,
  };
  const erros: Record<string, string> = {};
  if (v.cliente_nome.length < 2) erros.cliente_nome = "Informe o nome do cliente";
  if (v.cliente_celular.length < 10 || v.cliente_celular.length > 11) erros.cliente_celular = "Celular com DDD (10 ou 11 dígitos)";
  if (v.cliente_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.cliente_email)) erros.cliente_email = "E-mail inválido";
  if (v.placa && !/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(v.placa)) erros.placa = "Placa no formato ABC1D23 ou ABC1234";
  if (!["carro", "moto", "caminhao"].includes(v.tipo)) erros.tipo = "Escolha o tipo";
  if (!v.marca) erros.marca = "Informe a marca";
  if (!v.modelo) erros.modelo = "Informe o modelo";
  if (v.ano_modelo != null && (!Number.isInteger(v.ano_modelo) || v.ano_modelo < 1950 || v.ano_modelo > 2100)) erros.ano_modelo = "Ano inválido";
  if (!v.valor_fipe_centavos) erros.valor_fipe = "Informe o valor FIPE";
  if (!v.uf || !UFS.includes(v.uf)) erros.uf = "Escolha o estado onde o veículo circula";
  return { v, erros };
}

export async function criarNegociacao(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const u = await usuarioAtual();
  if (!u) redirect("/login");
  const { v, erros } = lerNegociacao(fd);
  if (Object.keys(erros).length) return { erros };
  const sb = await supabaseServer();
  const base = String(fd.get("base") || "") || u.base_id;
  const { data, error } = await sb.from("negociacoes").insert({ ...v, base_id: u.papel === "admin" && base ? base : u.base_id ?? base, vendedor_id: u.id }).select("id").single();
  if (error) return { erro: error.message };
  await sb.from("eventos").insert({ negociacao_id: data.id, tipo: "criada", vendedor_id: u.id });
  revalidatePath("/negociacoes");
  redirect(`/negociacoes/${data.id}`);
}

export async function editarNegociacao(id: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const u = await usuarioAtual();
  if (!u) redirect("/login");
  const { v, erros } = lerNegociacao(fd);
  if (Object.keys(erros).length) return { erros };
  const sb = await supabaseServer();
  const { error } = await sb.from("negociacoes").update({ ...v, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { erro: error.message };
  await sb.from("eventos").insert({ negociacao_id: id, tipo: "editada", detalhe: "Dados do cliente/veículo atualizados", vendedor_id: u.id });
  revalidatePath(`/negociacoes/${id}`);
  redirect(`/negociacoes/${id}`);
}

export async function moverEtapa(id: string, etapa: string, motivo?: string) {
  const u = await usuarioAtual();
  if (!u || !ETAPAS.some(e => e.id === etapa)) return { erro: "Etapa inválida" };
  const sb = await supabaseServer();
  const { error } = await sb.from("negociacoes").update({ etapa, motivo_perda: etapa === "perdida" ? motivo || null : null, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { erro: error.message };
  await sb.from("eventos").insert({ negociacao_id: id, tipo: "etapa", detalhe: ETAPAS.find(e => e.id === etapa)!.nome + (etapa === "perdida" && motivo ? ` — ${motivo}` : ""), vendedor_id: u.id });
  revalidatePath("/negociacoes"); revalidatePath(`/negociacoes/${id}`); revalidatePath("/");
  return { ok: true };
}

export type Ajustes = { plano?: string | null; adicionais?: Record<string, string[]>; adesoes?: Record<string, number>; cupom_pct?: number | null; data?: string; base?: string };

async function montar(negId: string, aj: Ajustes) {
  const u = await usuarioAtual();
  if (!u) throw new Error("Sessão expirada");
  const { dados, getLista, sb } = await carregarDados();
  const { data: n, error } = await sb.from("negociacoes").select("*").eq("id", negId).single();
  if (error || !n) throw new Error("Negociação não encontrada");
  const admin = u.papel === "admin";
  const entrada: Entrada = {
    data: admin && aj.data ? aj.data : hojeSP(),
    base: (admin && aj.base) || n.base_id || u.base_id || "",
    uf: n.uf, tipo: n.tipo, marca: n.marca, modelo: n.modelo, ano_modelo: n.ano_modelo,
    valor_fipe_centavos: Number(n.valor_fipe_centavos), plano: aj.plano || null,
    adicionais: aj.adicionais ?? {}, adesoes: aj.adesoes ?? {}, cupom_pct: aj.cupom_pct || null,
  };
  const resultado = await cotar(entrada, dados, getLista);
  return { u, n, sb, dados, entrada, resultado };
}

export async function simular(negId: string, aj: Ajustes): Promise<Resultado> {
  try { return (await montar(negId, aj)).resultado; }
  catch (e: any) { return { status: "erro", erro: "entrada_invalida", mensagem: e.message }; }
}

export async function gerarCotacao(negId: string, aj: Ajustes): Promise<{ erro?: string; numero?: number }> {
  let m;
  try { m = await montar(negId, aj); } catch (e: any) { return { erro: e.message }; }
  const { u, n, sb, dados, entrada, resultado } = m;
  if (resultado.status === "erro") return { erro: resultado.mensagem };
  if (resultado.status === "ok" && !entrada.plano) return { erro: "Escolha o plano do cliente antes de gerar a cotação" };
  const regional = dados.regionais.find(r => r.id === resultado.regional);
  const tabela = dados.tabelas.find(t => t.id === resultado.tabela);
  const categoria = dados.categorias.find(c => c.id === resultado.categoria);
  const base = dados.bases.find(b => b.id === entrada.base);
  const retrato = {
    gerada_em: new Date().toISOString(), data: entrada.data,
    vendedor: { id: u.id, nome: u.nome, whatsapp: u.whatsapp, email: u.email },
    base: { id: entrada.base, nome: base?.nome },
    cliente: { nome: n.cliente_nome, celular: n.cliente_celular, email: n.cliente_email },
    veiculo: { placa: n.placa, tipo: n.tipo, marca: n.marca, modelo: n.modelo, ano_modelo: n.ano_modelo, valor_fipe_centavos: Number(n.valor_fipe_centavos), uf: n.uf },
    regional: { id: resultado.regional, nome: regional?.nome }, tabela: { id: resultado.tabela, nome: tabela?.nome },
    categoria: resultado.categoria ? { id: resultado.categoria, nome: categoria?.nome } : null,
    entrada, resultado,
  };
  const { data: c, error } = await sb.from("cotacoes").insert({
    negociacao_id: negId, vendedor_id: u.id, status: resultado.status,
    plano_escolhido: resultado.status === "ok" ? entrada.plano : null,
    valida_ate: resultado.status === "ok" ? resultado.valida_ate : null, retrato,
  }).select("numero").single();
  if (error) return { erro: error.message };
  await sb.from("eventos").insert({ negociacao_id: negId, tipo: "cotacao", detalhe: `Cotação nº ${String(c.numero).padStart(6, "0")}${resultado.status === "fora_da_tabela" ? " (fora da tabela)" : ""}`, vendedor_id: u.id });
  if (n.etapa === "novo_lead") await sb.from("negociacoes").update({ etapa: "cotacao", updated_at: new Date().toISOString() }).eq("id", negId);
  revalidatePath(`/negociacoes/${negId}`); revalidatePath("/negociacoes"); revalidatePath("/cotacoes"); revalidatePath("/");
  return { numero: c.numero };
}

export async function registrarEnvio(negId: string, numero: number) {
  const u = await usuarioAtual();
  if (!u) return;
  const sb = await supabaseServer();
  await sb.from("eventos").insert({ negociacao_id: negId, tipo: "proposta_enviada", detalhe: `Proposta nº ${String(numero).padStart(6, "0")} enviada pelo WhatsApp`, vendedor_id: u.id });
  const { data: n } = await sb.from("negociacoes").select("etapa").eq("id", negId).single();
  if (n && ["novo_lead", "cotacao"].includes(n.etapa)) await sb.from("negociacoes").update({ etapa: "em_negociacao", updated_at: new Date().toISOString() }).eq("id", negId);
  revalidatePath(`/negociacoes/${negId}`); revalidatePath("/negociacoes"); revalidatePath("/");
}
