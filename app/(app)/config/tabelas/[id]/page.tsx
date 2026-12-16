import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TabelaEditor } from "@/components/TabelaEditor";

export const metadata = { title: "Tabela de preços" };

export default async function Tabela({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const [{ data: t }, { data: categorias }, { data: planos }, { data: listas }] = await Promise.all([
    sb.from("tabelas").select("*").eq("id", id).maybeSingle(), sb.from("categorias").select("id,nome").order("desempate"),
    sb.from("planos").select("id,nome,tipo_veiculo").order("ordem"), sb.from("listas_veiculos").select("id").order("id"),
  ]);
  if (!t) notFound();
  const ORDEM = ["carro", "importado", "caminhonete_especial", "van", "moto", "caminhao"];
  const cats = [...(categorias ?? [])].sort((a, b) => ORDEM.indexOf(a.id) - ORDEM.indexOf(b.id));
  return (
    <div>
      <Link href="/config/tabelas" className="text-sm font-semibold text-tinta/55">← Tabelas</Link>
      <h2 className="text-xl font-extrabold mt-2 mb-4">{t.nome}</h2>
      <TabelaEditor tabela={t} categorias={cats} planos={planos ?? []} listas={(listas ?? []).map(l => l.id)} />
    </div>
  );
}
