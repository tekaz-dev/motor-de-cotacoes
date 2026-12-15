import { supabaseServer } from "@/lib/supabase/server";
import { SaveForm } from "@/components/SaveForm";
import { salvarUsuario } from "../actions";
import { celularBR } from "@/lib/format";

export default async function Usuarios() {
  const sb = await supabaseServer();
  const [{ data }, { data: bases }] = await Promise.all([sb.from("profiles").select("*").order("nome"), sb.from("bases").select("id,nome").order("nome")]);
  const Form = ({ p }: { p?: any }) => (
    <SaveForm acao={salvarUsuario} className="card p-4" botao={p ? "Salvar" : "Criar usuário"} compacto>
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-3">
        <label><span className="rotulo">Nome</span><input name="nome" defaultValue={p?.nome} className="campo-sm" /></label>
        <label><span className="rotulo">E-mail</span><input name="email" type="email" defaultValue={p?.email} readOnly={!!p} className={`campo-sm ${p ? "bg-papel text-tinta/60" : ""}`} /></label>
        <label><span className="rotulo">{p ? "Nova senha (opcional)" : "Senha inicial"}</span><input name="senha" type="password" autoComplete="new-password" className="campo-sm" /></label>
        <label><span className="rotulo">Perfil</span><select name="papel" defaultValue={p?.papel ?? "vendedor"} className="campo-sm"><option value="vendedor">Vendedor</option><option value="admin">Administrador</option></select></label>
        <label><span className="rotulo">Base</span><select name="base_id" defaultValue={p?.base_id ?? ""} className="campo-sm"><option value="">—</option>{(bases ?? []).map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></label>
        <label><span className="rotulo">WhatsApp (aparece na proposta)</span><input name="whatsapp" defaultValue={p?.whatsapp ? celularBR(p.whatsapp) : ""} className="campo-sm" /></label>
      </div>
      {p && <label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" name="ativo" defaultChecked={p.ativo} className="accent-tinta" />Ativo (desmarque para bloquear o acesso)</label>}
    </SaveForm>
  );
  return (
    <div className="space-y-3">
      <p className="subtitulo">Vendedor cota e acompanha as próprias negociações. Administrador vê tudo e mexe na Configuração.</p>
      <h2 className="font-bold">Novo usuário</h2><Form />
      <h2 className="font-bold pt-4">Usuários ({data?.length})</h2>
      {(data ?? []).map(p => <Form key={p.id} p={p} />)}
    </div>
  );
}
