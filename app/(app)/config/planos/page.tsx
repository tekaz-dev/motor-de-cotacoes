import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";

export default async function Planos() {
  const sb = await supabaseServer();
  const { data } = await sb.from("planos").select("id,nome,descricao,tipo_veiculo,ordem,regionais").order("ordem");
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center"><p className="subtitulo">Clique num plano para editar a composição por regional.</p><Link href="/config/planos/novo" className="btn-primario btn-sm">+ Novo plano</Link></div>
      <div className="grid gap-3 sm:grid-cols-3">
        {(data ?? []).map(p => <Link key={p.id} href={`/config/planos/${p.id}`} className="card p-5 hover:border-tinta/30"><p className="font-bold">{p.nome}</p><p className="text-sm text-tinta/60">{p.descricao}</p><p className="text-xs text-tinta/45 mt-2">{p.tipo_veiculo} · {p.regionais.length} regionais · ordem {p.ordem}</p></Link>)}
      </div>
    </div>
  );
}
