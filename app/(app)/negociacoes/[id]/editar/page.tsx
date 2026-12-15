import { notFound } from "next/navigation";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { NegociacaoForm } from "@/components/NegociacaoForm";
import { editarNegociacao } from "../../actions";

export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: n } = await sb.from("negociacoes").select("*").eq("id", id).maybeSingle();
  if (!n) notFound();
  return (
    <div className="max-w-3xl">
      <Link href={`/negociacoes/${id}`} className="text-sm font-semibold text-tinta/55 hover:text-tinta">← Voltar</Link>
      <h1 className="titulo mt-2 mb-6">Editar dados</h1>
      <NegociacaoForm acao={editarNegociacao.bind(null, id)} inicial={{ ...n, valor_fipe_centavos: Number(n.valor_fipe_centavos) }} textoBotao="Salvar e voltar a cotar" />
    </div>
  );
}
