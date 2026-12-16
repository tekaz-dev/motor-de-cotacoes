import "server-only";
import { supabaseServer } from "./supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Dados, ListaVeiculos } from "./engine/types";

/** Monta o objeto de dados do motor a partir do banco (mesmo formato do dados.json). */
export async function carregarDados(cliente?: SupabaseClient) {
  const sb = cliente ?? (await supabaseServer());
  const q = async (t: string, ordem = "id") => {
    const { data, error } = await sb.from(t).select("*").order(ordem);
    if (error) throw new Error(`${t}: ${error.message}`);
    return data as any[];
  };
  const [regionais, bases, categorias, servicos, adicionais, planos, tabelas] = await Promise.all([
    q("regionais", "nome"), q("bases", "nome"), q("categorias", "desempate"), q("servicos", "nome"),
    q("adicionais", "nome"), q("planos", "ordem"), q("tabelas", "vigente_de"),
  ]);
  const dados: Dados = { regionais, bases, categorias, servicos, adicionais, planos, tabelas };
  const getLista = async (id: string): Promise<ListaVeiculos | null> => {
    const { data } = await sb.from("listas_veiculos").select("conteudo").eq("id", id).maybeSingle();
    return (data?.conteudo as ListaVeiculos) ?? null;
  };
  return { dados, getLista, sb };
}

export async function usuarioAtual() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return perfil ? { ...perfil, id: user.id } as { id: string; nome: string; email: string; papel: "admin" | "vendedor"; base_id: string | null; whatsapp: string | null; ativo: boolean } : null;
}
