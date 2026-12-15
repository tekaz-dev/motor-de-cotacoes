import { supabaseServer } from "@/lib/supabase/server";
import { SaveForm } from "@/components/SaveForm";
import { salvarRegional } from "../actions";
import { UFS } from "@/lib/format";

export default async function Regionais() {
  const sb = await supabaseServer();
  const { data } = await sb.from("regionais").select("*").order("nome");
  const Form = ({ r }: { r?: any }) => (
    <SaveForm acao={salvarRegional} className="card p-4" botao={r ? "Salvar" : "Criar regional"} compacto>
      <input type="hidden" name="id" value={r?.id ?? ""} />
      <div className="flex flex-wrap gap-3 items-end mb-3">
        <label className="flex-1 min-w-48"><span className="rotulo">Nome</span><input name="nome" defaultValue={r?.nome} className="campo-sm" /></label>
        {r && <span className="text-xs text-tinta/45 pb-2">id: {r.id}</span>}
      </div>
      <p className="rotulo">Estados</p>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {UFS.map(u => <label key={u} className="cursor-pointer"><input type="checkbox" name="ufs" value={u} defaultChecked={r?.ufs.includes(u)} className="peer sr-only" /><span className="chip border border-linha peer-checked:bg-tinta peer-checked:text-white peer-checked:border-tinta">{u}</span></label>)}
      </div>
    </SaveForm>
  );
  return (
    <div className="space-y-3">
      <p className="subtitulo">A regional da cotação sai do estado onde o veículo circula.</p>
      {(data ?? []).map(r => <Form key={r.id} r={r} />)}
      <h2 className="font-bold pt-4">Nova regional</h2><Form />
    </div>
  );
}
