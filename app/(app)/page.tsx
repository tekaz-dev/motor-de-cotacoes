import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { usuarioAtual } from "@/lib/dados";
import { dataHoraBR, ETAPAS, hojeSP } from "@/lib/format";

export const metadata = { title: "Início" };

export default async function Inicio() {
  const sb = await supabaseServer();
  const u = (await usuarioAtual())!;
  const hoje = hojeSP();
  const inicio = new Date(`${hoje}T00:00:00-03:00`).toISOString();
  const conta = async (t: string, f: (q: any) => any) => { const { count } = await f(sb.from(t).select("*", { count: "exact", head: true })); return count ?? 0; };
  const [abertas, cotHoje, enviadasHoje, vendasHoje, porEtapa, { data: recentes }] = await Promise.all([
    conta("negociacoes", q => q.in("etapa", ["novo_lead", "cotacao", "em_negociacao"])),
    conta("cotacoes", q => q.gte("created_at", inicio)),
    conta("eventos", q => q.eq("tipo", "proposta_enviada").gte("created_at", inicio)),
    conta("eventos", q => q.eq("tipo", "etapa").eq("detalhe", "Venda").gte("created_at", inicio)),
    Promise.all(ETAPAS.map(e => conta("negociacoes", q => q.eq("etapa", e.id)))),
    sb.from("negociacoes").select("id,cliente_nome,modelo,etapa,updated_at").in("etapa", ["novo_lead", "cotacao", "em_negociacao"]).order("updated_at", { ascending: true }).limit(5),
  ]);
  const total = porEtapa.reduce((a, b) => a + b, 0) || 1;
  const cards = [
    { n: abertas, t: "Negociações abertas", s: "novo lead, cotação e em negociação" },
    { n: cotHoje, t: "Cotações hoje", s: "geradas desde 00h" },
    { n: enviadasHoje, t: "Propostas enviadas hoje", s: "pelo WhatsApp" },
    { n: vendasHoje, t: "Vendas hoje", s: "negociações fechadas" },
  ];
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="subtitulo">Olá, {u.nome.split(" ")[0]}</p><h1 className="titulo">Resumo do dia</h1></div>
        <Link href="/negociacoes/nova" className="btn-farol w-full sm:w-auto">+ Nova negociação</Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(c => (
          <div key={c.t} className="card p-4 sm:p-5">
            <p className="text-3xl sm:text-4xl font-extrabold num">{c.n}</p>
            <p className="mt-1 font-semibold text-sm">{c.t}</p><p className="text-xs text-tinta/50">{c.s}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <h2 className="font-bold mb-4">Funil agora</h2>
          <div className="space-y-3">
            {ETAPAS.map((e, i) => (
              <Link href="/negociacoes" key={e.id} className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-sm group">
                <span className="text-tinta/70 group-hover:text-tinta">{e.nome}</span>
                <span className="h-2.5 rounded-full bg-papel overflow-hidden"><span className="block h-full rounded-full bg-tinta" style={{ width: `${(porEtapa[i] / total) * 100}%`, background: e.id === "venda" ? "var(--color-mar)" : e.id === "perdida" ? "var(--color-alerta)" : undefined }} /></span>
                <span className="text-right font-semibold num">{porEtapa[i]}</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-bold">Precisam de atenção</h2>
          <p className="text-xs text-tinta/50 mb-3">Abertas há mais tempo sem movimento</p>
          {!recentes?.length ? <p className="text-sm text-tinta/50">Nada pendente. Que tal começar uma negociação?</p> : (
            <ul className="divide-y divide-linha">
              {recentes.map(n => (
                <li key={n.id}><Link href={`/negociacoes/${n.id}`} className="flex justify-between gap-2 py-2.5 text-sm hover:text-mar">
                  <span className="min-w-0"><b className="block truncate">{n.cliente_nome}</b><span className="text-xs text-tinta/55 truncate block">{n.modelo}</span></span>
                  <span className="text-xs text-tinta/45 shrink-0">{dataHoraBR(n.updated_at)}</span></Link></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
