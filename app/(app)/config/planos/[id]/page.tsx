import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { PlanoEditor } from "@/components/PlanoEditor";

export default async function Plano({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const [{ data: plano }, { data: regionais }, { data: servicos }, { data: adicionais }] = await Promise.all([
    id === "novo" ? Promise.resolve({ data: null }) : sb.from("planos").select("*").eq("id", id).maybeSingle(),
    sb.from("regionais").select("id,nome").order("nome"), sb.from("servicos").select("id,nome").order("nome"), sb.from("adicionais").select("id,nome,preco_centavos").order("nome"),
  ]);
  if (id !== "novo" && !plano) notFound();
  return (
    <div>
      <Link href="/config/planos" className="text-sm font-semibold text-tinta/55">← Planos</Link>
      <h2 className="text-xl font-extrabold mt-2 mb-4">{plano?.nome ?? "Novo plano"}</h2>
      <PlanoEditor plano={plano} regionais={regionais ?? []} servicos={servicos ?? []} adicionais={adicionais ?? []} />
    </div>
  );
}
