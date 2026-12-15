import { supabaseServer } from "@/lib/supabase/server";
import { SaveForm } from "@/components/SaveForm";
import { salvarBase } from "../actions";

export default async function Bases() {
  const sb = await supabaseServer();
  const [{ data }, { data: regs }] = await Promise.all([sb.from("bases").select("*").order("nome"), sb.from("regionais").select("id,nome").order("nome")]);
  const Form = ({ b }: { b?: any }) => (
    <SaveForm acao={salvarBase} className="card p-4" botao={b ? "Salvar" : "Criar base"} compacto>
      <input type="hidden" name="id" value={b?.id ?? ""} />
      <div className="grid sm:grid-cols-[1fr_160px] gap-3 mb-3">
        <label><span className="rotulo">Nome</span><input name="nome" defaultValue={b?.nome} className="campo-sm" /></label>
        <label><span className="rotulo">Público</span><select name="publico" defaultValue={b?.publico ?? "interno"} className="campo-sm"><option value="interno">Interno</option><option value="externo">Externo</option></select></label>
      </div>
      <p className="rotulo">Regionais atendidas</p>
      <div className="flex flex-wrap gap-3 mb-3">{(regs ?? []).map(r => <label key={r.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="regionais" value={r.id} defaultChecked={b?.regionais.includes(r.id)} className="accent-tinta" />{r.nome}</label>)}</div>
    </SaveForm>
  );
  return (
    <div className="space-y-3">
      <p className="subtitulo">A base precisa atender a regional para poder cotar nela.</p>
      {(data ?? []).map(b => <Form key={b.id} b={b} />)}
      <h2 className="font-bold pt-4">Nova base</h2><Form />
    </div>
  );
}
