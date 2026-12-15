import { supabaseServer } from "@/lib/supabase/server";
import { SaveForm } from "@/components/SaveForm";
import { salvarAdicional } from "../actions";
import { dinheiroInput } from "@/lib/format";

export default async function Adicionais() {
  const sb = await supabaseServer();
  const { data } = await sb.from("adicionais").select("*").order("nome");
  const Form = ({ a }: { a?: any }) => (
    <SaveForm acao={salvarAdicional} className="card p-4" botao={a ? "Salvar" : "Criar adicional"} compacto>
      <input type="hidden" name="id" value={a?.id ?? ""} />
      <div className="grid sm:grid-cols-[1fr_160px] gap-3 mb-3">
        <label><span className="rotulo">Nome</span><input name="nome" defaultValue={a?.nome} className="campo-sm" /></label>
        <label><span className="rotulo">Preço de referência (R$)</span><input name="preco" defaultValue={dinheiroInput(a?.preco_centavos ?? 0)} inputMode="decimal" className="campo-sm num" /></label>
      </div>
      <p className="rotulo">Não pode ir junto com</p>
      <div className="flex flex-wrap gap-3 mb-3">{(data ?? []).filter(o => o.id !== a?.id).map(o => <label key={o.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="conflita_com" value={o.id} defaultChecked={a?.conflita_com.includes(o.id)} className="accent-tinta" />{o.nome}</label>)}</div>
    </SaveForm>
  );
  return (
    <div className="space-y-3">
      <p className="subtitulo">O preço cobrado na cotação é o definido no plano de cada regional (Configuração › Planos). Este é o preço sugerido ao incluir o adicional num plano.</p>
      {(data ?? []).map(a => <Form key={a.id} a={a} />)}
      <h2 className="font-bold pt-4">Novo adicional</h2><Form />
    </div>
  );
}
