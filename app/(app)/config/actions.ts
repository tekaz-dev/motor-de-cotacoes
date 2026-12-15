"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { usuarioAtual } from "@/lib/dados";
import { hojeSP, parseDinheiro, soDigitos, UFS } from "@/lib/format";
import type { Estado } from "@/components/SaveForm";

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const lista = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);

async function exigirAdmin() {
  const u = await usuarioAtual();
  if (!u || u.papel !== "admin") throw new Error("Apenas administradores");
  return { u, sb: await supabaseServer() };
}
async function salvar(tabela: string, linha: Record<string, unknown>, caminho: string): Promise<Estado> {
  try {
    const { sb } = await exigirAdmin();
    const { error } = await sb.from(tabela).upsert(linha);
    if (error) return { erro: error.message };
    revalidatePath(caminho);
    return { ok: "Salvo ✓" };
  } catch (e: any) { return { erro: e.message }; }
}

export async function salvarRegional(_: Estado, fd: FormData): Promise<Estado> {
  const nome = txt(fd, "nome"); const id = txt(fd, "id") || slug(nome);
  const ufs = lista(fd, "ufs").filter(u => UFS.includes(u));
  if (!nome) return { erro: "Informe o nome" };
  const { sb } = await exigirAdmin();
  const { data: outras } = await sb.from("regionais").select("id,nome,ufs").neq("id", id);
  for (const o of outras ?? []) {
    const repetida = ufs.find(u => o.ufs.includes(u));
    if (repetida) return { erro: `${repetida} já pertence à regional ${o.nome}: cada estado fica em uma regional só` };
  }
  return salvar("regionais", { id, nome, ufs }, "/config/regionais");
}
export async function salvarBase(_: Estado, fd: FormData): Promise<Estado> {
  const nome = txt(fd, "nome"); if (!nome) return { erro: "Informe o nome" };
  return salvar("bases", { id: txt(fd, "id") || slug(nome).replace(/_/g, "-"), nome, publico: txt(fd, "publico") || null, regionais: lista(fd, "regionais") }, "/config/bases");
}
export async function salvarServico(_: Estado, fd: FormData): Promise<Estado> {
  const nome = txt(fd, "nome"); if (!nome) return { erro: "Informe o nome" };
  return salvar("servicos", { id: txt(fd, "id") || slug(nome), nome, tipo: txt(fd, "tipo") || "beneficio", descricao: txt(fd, "descricao") || null }, "/config/servicos");
}
export async function salvarAdicional(_: Estado, fd: FormData): Promise<Estado> {
  const nome = txt(fd, "nome"); const preco = parseDinheiro(txt(fd, "preco"));
  if (!nome) return { erro: "Informe o nome" };
  if (preco == null) return { erro: "Preço inválido" };
  const id = txt(fd, "id") || slug(nome);
  return salvar("adicionais", { id, nome, preco_centavos: preco, conflita_com: lista(fd, "conflita_com").filter(c => c !== id) }, "/config/adicionais");
}
export async function salvarPlano(_: Estado, fd: FormData): Promise<Estado> {
  const nome = txt(fd, "nome"); if (!nome) return { erro: "Informe o nome" };
  let composicao: unknown;
  try { composicao = JSON.parse(txt(fd, "composicao") || "{}"); } catch { return { erro: "Composição inválida" }; }
  const id = txt(fd, "id") || slug(nome);
  const r = await salvar("planos", { id, nome, descricao: txt(fd, "descricao"), tipo_veiculo: txt(fd, "tipo_veiculo"), ordem: Number(txt(fd, "ordem")) || 10, regionais: lista(fd, "regionais"), composicao }, "/config/planos");
  revalidatePath(`/config/planos/${id}`);
  return r;
}
export async function salvarTabela(_: Estado, fd: FormData): Promise<Estado> {
  const id = txt(fd, "id");
  const vigente_de = txt(fd, "vigente_de"), vigente_ate = txt(fd, "vigente_ate") || null;
  if (!vigente_de) return { erro: "Informe o início da vigência" };
  if (vigente_ate && vigente_ate < vigente_de) return { erro: "O fim da vigência é antes do início" };
  const adesao = parseDinheiro(txt(fd, "adesao_padrao"));
  if (adesao == null) return { erro: "Adesão padrão inválida" };
  let faixas: any[];
  try { faixas = JSON.parse(txt(fd, "faixas")); } catch { return { erro: "Faixas inválidas" }; }
  const porCat: Record<string, any[]> = {};
  for (const f of faixas) {
    if (!(f.fipe_de_centavos >= 0 && f.fipe_ate_centavos >= f.fipe_de_centavos)) return { erro: `Faixa de ${f.categoria} com valores inválidos` };
    (porCat[f.categoria] ??= []).push(f);
  }
  for (const [cat, fs] of Object.entries(porCat)) {
    fs.sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos);
    for (let i = 1; i < fs.length; i++) if (fs[i].fipe_de_centavos <= fs[i - 1].fipe_ate_centavos) return { erro: `Faixas de ${cat} se sobrepõem` };
  }
  const r = await salvar("tabelas", { id, regional: txt(fd, "regional"), nome: txt(fd, "nome"), vigente_de, vigente_ate, adesao_padrao_centavos: adesao, lista_de_veiculos: txt(fd, "lista_de_veiculos"), faixas }, "/config/tabelas");
  revalidatePath(`/config/tabelas/${id}`);
  return r;
}
export async function duplicarTabela(id: string) {
  const { sb } = await exigirAdmin();
  const { data: t } = await sb.from("tabelas").select("*").eq("id", id).single();
  if (!t) return;
  const hoje = hojeSP();
  let novoId = `${t.regional}-${hoje}`; let i = 2;
  while ((await sb.from("tabelas").select("id").eq("id", novoId).maybeSingle()).data) novoId = `${t.regional}-${hoje}-${i++}`;
  const { error } = await sb.from("tabelas").insert({ ...t, id: novoId, nome: `${t.nome} (nova vigência)`, vigente_de: hoje, vigente_ate: null });
  if (error) throw new Error(error.message);
  revalidatePath("/config/tabelas");
  redirect(`/config/tabelas/${novoId}`);
}

export async function salvarUsuario(_: Estado, fd: FormData): Promise<Estado> {
  try {
    const { u } = await exigirAdmin();
    const adm = supabaseAdmin();
    const id = txt(fd, "id"), email = txt(fd, "email").toLowerCase(), senha = txt(fd, "senha"), nome = txt(fd, "nome");
    const papel = txt(fd, "papel") === "admin" ? "admin" : "vendedor", base_id = txt(fd, "base_id") || null;
    const whatsapp = soDigitos(txt(fd, "whatsapp")) || null, ativo = fd.get("ativo") !== null || !id;
    if (!nome) return { erro: "Informe o nome" };
    if (senha && senha.length < 8) return { erro: "Senha com pelo menos 8 caracteres" };
    if (id === u.id && (papel !== "admin" || !ativo)) return { erro: "Você não pode tirar o seu próprio acesso de administrador" };
    let uid = id;
    if (!id) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "E-mail inválido" };
      if (!senha) return { erro: "Defina uma senha inicial" };
      const { data, error } = await adm.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome, whatsapp }, app_metadata: { papel, base_id } });
      if (error) return { erro: error.message.includes("already") ? "Já existe um usuário com esse e-mail" : error.message };
      uid = data.user.id;
    } else {
      const { error } = await adm.auth.admin.updateUserById(id, { ...(senha ? { password: senha } : {}), app_metadata: { papel, base_id }, ban_duration: ativo ? "none" : "876000h" });
      if (error) return { erro: error.message };
    }
    const { error } = await adm.from("profiles").upsert({ id: uid, nome, email: email || undefined, papel, base_id, whatsapp, ativo });
    if (error) return { erro: error.message };
    revalidatePath("/config/usuarios");
    return { ok: id ? "Salvo ✓" : "Usuário criado ✓" };
  } catch (e: any) { return { erro: e.message }; }
}
