import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl, dataBR, dataHoraBR, hojeSP } from "@/lib/format";

export const metadata = { title: "Cotações" };

export default async function Cotacoes({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("cotacoes").select("numero,token,status,valida_ate,created_at,negociacao_id,retrato").order("numero", { ascending: false }).limit(200);
  const num = parseInt(q.replace(/\D/g, ""), 10);
  if (num) query = query.eq("numero", num);
  const { data } = await query;
  const hoje = hojeSP();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div><h1 className="titulo">Cotações</h1><p className="subtitulo">Histórico de tudo o que foi cotado. Cada cotação é um retrato e não muda mais.</p></div>
        <form><input name="q" defaultValue={q} placeholder="Nº da cotação" inputMode="numeric" className="campo h-10 w-44" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="tabela-lista min-w-[720px]">
          <thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Veículo</th><th>Plano</th><th>Mensalidade</th><th>Validade</th><th></th></tr></thead>
          <tbody>
            {(data ?? []).map(c => {
              const r: any = c.retrato;
              const pl = r.resultado.status === "ok" ? r.resultado.planos.find((p: any) => p.selecionado) : null;
              return (
                <tr key={c.numero}>
                  <td className="font-semibold num">{String(c.numero).padStart(6, "0")}</td>
                  <td className="text-tinta/60 whitespace-nowrap">{dataHoraBR(c.created_at)}</td>
                  <td><Link className="font-semibold hover:underline" href={`/negociacoes/${c.negociacao_id}`}>{r.cliente.nome}</Link></td>
                  <td className="text-tinta/70 max-w-56 truncate">{r.veiculo.marca} {r.veiculo.modelo}</td>
                  <td>{pl ? pl.nome : <span className="chip bg-alerta-claro text-alerta">Fora da tabela</span>}</td>
                  <td className="num">{pl ? brl(pl.mensalidade_final_centavos) : "—"}</td>
                  <td className="whitespace-nowrap">{c.valida_ate ? <span className={c.valida_ate < hoje ? "text-alerta" : ""}>{dataBR(c.valida_ate)}</span> : "—"}</td>
                  <td><a className="btn-sec btn-sm" href={`/p/${c.token}`} target="_blank">Proposta</a></td>
                </tr>
              );
            })}
            {!data?.length && <tr><td colSpan={8} className="text-center text-tinta/50 py-10">Nenhuma cotação ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
