import { supabaseServer } from "@/lib/supabase/server";
import { SaveForm } from "@/components/SaveForm";
import { salvarServico } from "../actions";

export default async function Servicos() {
  const sb = await supabaseServer();
  const { data } = await sb.from("servicos").select("*").order("tipo").order("nome");
  const Form = ({ s }: { s?: any }) => (
    <SaveForm acao={salvarServico} className="card p-3 grid gap-2 sm:grid-cols-[1fr_140px_1fr_auto] sm:items-end" botao={s ? "Salvar" : "Criar"} compacto>
      <input type="hidden" name="id" value={s?.id ?? ""} />
      <label><span className="rotulo">Nome</span><input name="nome" defaultValue={s?.nome} className="campo-sm" /></label>
      <label><span className="rotulo">Tipo</span><select name="tipo" defaultValue={s?.tipo ?? "beneficio"} className="campo-sm"><option value="beneficio">Benefício</option><option value="assistencia">Assistência</option></select></label>
      <label><span className="rotulo">Descrição</span><input name="descricao" defaultValue={s?.descricao ?? ""} className="campo-sm" /></label>
    </SaveForm>
  );
  return (
    <div className="space-y-2">
      <p className="subtitulo mb-2">O detalhe de cada serviço (ex.: “500km de ida e 500km de volta”) é definido no plano, por regional.</p>
      <h2 className="font-bold">Novo serviço</h2><Form />
      <h2 className="font-bold pt-4">Catálogo ({data?.length})</h2>
      {(data ?? []).map(s => <Form key={s.id} s={s} />)}
    </div>
  );
}
