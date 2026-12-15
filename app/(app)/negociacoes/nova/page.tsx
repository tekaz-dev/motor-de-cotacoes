import { NegociacaoForm } from "@/components/NegociacaoForm";
import { criarNegociacao } from "../actions";
import { usuarioAtual } from "@/lib/dados";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Nova negociação" };

export default async function Nova() {
  const u = await usuarioAtual();
  const sb = await supabaseServer();
  const { data: bases } = u?.papel === "admin" ? await sb.from("bases").select("id,nome").order("nome") : { data: null };
  return (
    <div className="max-w-3xl">
      <h1 className="titulo">Nova negociação</h1>
      <p className="subtitulo mt-1 mb-6">Cadastre o cliente e o veículo. Na próxima tela você já vê os planos com preço.</p>
      <NegociacaoForm acao={criarNegociacao} bases={bases ?? undefined} baseAtual={u?.base_id} textoBotao="Salvar e cotar →" />
    </div>
  );
}
