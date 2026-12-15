import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { dataBR, hojeSP } from "@/lib/format";
import { duplicarTabela } from "../actions";

export default async function Tabelas() {
  const sb = await supabaseServer();
  const [{ data }, { data: regs }] = await Promise.all([sb.from("tabelas").select("id,nome,regional,vigente_de,vigente_ate,adesao_padrao_centavos,faixas").order("regional").order("vigente_de", { ascending: false }), sb.from("regionais").select("id,nome")]);
  const nomeReg = Object.fromEntries((regs ?? []).map(r => [r.id, r.nome]));
  const hoje = hojeSP();
  return (
    <div className="card overflow-x-auto">
      <table className="tabela-lista min-w-[680px]">
        <thead><tr><th>Tabela</th><th>Regional</th><th>Vigência</th><th>Faixas</th><th></th></tr></thead>
        <tbody>
          {(data ?? []).map(t => {
            const vigente = t.vigente_de <= hoje && (!t.vigente_ate || hoje <= t.vigente_ate);
            return (
              <tr key={t.id}>
                <td><Link href={`/config/tabelas/${t.id}`} className="font-semibold hover:underline">{t.nome}</Link><span className="block text-xs text-tinta/45">{t.id}</span></td>
                <td>{nomeReg[t.regional]}</td>
                <td className="whitespace-nowrap">{dataBR(t.vigente_de)} → {t.vigente_ate ? dataBR(t.vigente_ate) : "sem fim"} {vigente && <span className="chip bg-mar-claro text-mar ml-1">vigente</span>}</td>
                <td className="num">{(t.faixas as any[]).length}</td>
                <td className="whitespace-nowrap text-right"><Link href={`/config/tabelas/${t.id}`} className="btn-sec btn-sm mr-1">Editar</Link>
                  <form action={duplicarTabela.bind(null, t.id)} className="inline"><button className="btn-ghost btn-sm">Criar nova vigência</button></form></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
