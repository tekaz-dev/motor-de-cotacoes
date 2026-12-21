import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { MoverRapido } from "@/components/MoverRapido";
import { brl, dataHoraBR, ETAPAS, NOME_UF } from "@/lib/format";

export const metadata = { title: "Funil" };
const TOPO: Record<string, string> = { novo_lead: "bg-tinta/30", cotacao: "bg-farol", em_negociacao: "bg-azul", venda: "bg-mar", perdida: "bg-alerta" };

export default async function Funil({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("negociacoes").select("id,numero,etapa,cliente_nome,marca,modelo,ano_modelo,valor_fipe_centavos,uf,updated_at").order("updated_at", { ascending: false }).limit(500);
  const termo = q.trim().replace(/[%,()]/g, "");
  if (termo) query = query.or(`cliente_nome.ilike.%${termo}%,modelo.ilike.%${termo}%,placa.ilike.%${termo}%`);
  const { data: negs } = await query;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div><h1 className="titulo">Funil</h1><p className="subtitulo">Cada card é uma negociação. Use as setas para mover de etapa<span className="sm:hidden"> e deslize para o lado para ver as outras</span>.</p></div>
        <div className="flex gap-2 w-full sm:w-auto">
          <form className="flex-1 sm:w-64" role="search"><input name="q" type="search" enterKeyHint="search" defaultValue={q} placeholder="Buscar cliente, modelo, placa…" className="campo h-11 sm:h-10" /></form>
          <Link href="/negociacoes/nova" className="btn-farol h-11 sm:h-10">+ Nova</Link>
        </div>
      </div>
      <nav aria-label="Etapas" className="sm:hidden -mx-4 px-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar">
        {ETAPAS.map(e => (
          <a key={e.id} href={`#etapa-${e.id}`} className="shrink-0 inline-flex items-center gap-2 h-9 rounded-full border border-linha bg-cartao px-3 text-[13px] font-semibold">
            <span className={`h-2 w-2 rounded-full ${TOPO[e.id]}`} />{e.nome}<span className="text-tinta/45 num">{(negs ?? []).filter(n => n.etapa === e.id).length}</span>
          </a>
        ))}
      </nav>
      <div className="-mx-4 px-4 lg:mx-0 lg:px-0 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-4 pb-4 no-scrollbar sm:[scrollbar-width:auto]">
        {ETAPAS.map(e => {
          const lista = (negs ?? []).filter(n => n.etapa === e.id);
          return (
            <section key={e.id} id={`etapa-${e.id}`} className="snap-start shrink-0 w-[86vw] sm:w-72 rounded-2xl bg-noite/60 border border-linha">
              <header className="p-3 border-b border-linha">
                <div className={`h-1 w-8 rounded-full mb-2 ${TOPO[e.id]}`} />
                <p className="font-bold text-sm flex justify-between">{e.nome}<span className="text-tinta/45">{lista.length}</span></p>
              </header>
              <div className="p-2 space-y-2 min-h-24 sm:max-h-[65vh] sm:overflow-y-auto">
                {lista.map(n => (
                  <div key={n.id} className="card p-3 hover:border-tinta/30 transition">
                    <Link href={`/negociacoes/${n.id}`} className="block">
                      <p className="font-semibold text-sm">{n.cliente_nome}</p>
                      <p className="text-xs text-tinta/60 truncate">{n.marca} {n.modelo}{n.ano_modelo ? ` · ${n.ano_modelo}` : ""}</p>
                      <p className="text-xs text-tinta/50 mt-1 num">{brl(Number(n.valor_fipe_centavos))} · {n.uf ? NOME_UF[n.uf] : "—"}</p>
                      <p className="text-[11px] text-tinta/40 mt-1">atualizada {dataHoraBR(n.updated_at)}</p>
                    </Link>
                    <div className="mt-2 border-t border-linha pt-1.5"><MoverRapido id={n.id} etapa={n.etapa} /></div>
                  </div>
                ))}
                {!lista.length && <p className="text-xs text-tinta/40 text-center py-6">Vazio</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
