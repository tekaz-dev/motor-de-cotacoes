// Carrega o dados.json no Supabase e cria os usuários de teste.
// Uso: npm run seed   (lê .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//                      SEED_SENHA_ADMIN, SEED_SENHA_VENDEDOR). Pode rodar de novo: faz upsert.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local");
const sb = createClient(url, key, { auth: { persistSession: false } });
const d = JSON.parse(readFileSync(new URL("../data/dados.json", import.meta.url), "utf8"));

async function up(tabela, linhas) {
  const { error } = await sb.from(tabela).upsert(linhas);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  console.log(`✓ ${tabela}: ${linhas.length}`);
}

await up("regionais", d.regionais);
await up("bases", d.bases);
await up("categorias", d.categorias);
await up("servicos", d.servicos.map(({ id, nome, tipo, descricao }) => ({ id, nome, tipo, descricao: descricao ?? null })));
await up("adicionais", d.adicionais);
await up("planos", d.planos);
await up("tabelas", d.tabelas.map(({ teto_centavos, ...t }) => t)); // teto é calculado das faixas (R11)
for (const [id, conteudo] of Object.entries(d.listas_de_veiculos)) await up("listas_veiculos", [{ id, conteudo }]);

const usuarios = [
  { email: "admin@faro-cotador.test", senha: process.env.SEED_SENHA_ADMIN, nome: "Ana Administradora", papel: "admin", base_id: "ligados-internos", whatsapp: "11999990001" },
  { email: "vendedor@faro-cotador.test", senha: process.env.SEED_SENHA_VENDEDOR, nome: "Victor Vendedor", papel: "vendedor", base_id: "ligados-internos", whatsapp: "11999990002" },
];
const { data: lista } = await sb.auth.admin.listUsers({ perPage: 1000 });
for (const u of usuarios) {
  if (!u.senha) { console.log(`- pulando ${u.email}: defina a senha no .env.local`); continue; }
  const attrs = { email: u.email, password: u.senha, email_confirm: true,
    user_metadata: { nome: u.nome, whatsapp: u.whatsapp }, app_metadata: { papel: u.papel, base_id: u.base_id } };
  const existente = lista?.users.find(x => x.email === u.email);
  const r = existente ? await sb.auth.admin.updateUserById(existente.id, attrs) : await sb.auth.admin.createUser(attrs);
  if (r.error) throw new Error(`${u.email}: ${r.error.message}`);
  const { error } = await sb.from("profiles").upsert({ id: r.data.user.id, nome: u.nome, email: u.email, papel: u.papel, base_id: u.base_id, whatsapp: u.whatsapp });
  if (error) throw new Error(error.message);
  console.log(`✓ usuário ${u.email} (${u.papel})`);
}
console.log("Pronto.");
