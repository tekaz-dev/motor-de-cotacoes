import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { usuarioAtual } from "@/lib/dados";
import { Cotador } from "@/components/Cotador";
import { PropostaAcoes } from "@/components/PropostaAcoes";
import { EtapaControl } from "@/components/EtapaControl";
import { brl, celularBR, dataBR, dataHoraBR, hojeSP, NOME_TIPO, NOME_UF, nomeEtapa } from "@/lib/format";

export const metadata = { title: "Negociação" };
const COR_ETAPA: Record<string, string> = { novo_lead: "bg-tinta/10", cotacao: "bg-farol-claro text-farol", em_negociacao: "bg-azul-claro text-azul", venda: "bg-mar-claro text-mar", perdida: "bg-alerta-claro text-alerta" };

export default async function Negociacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const u = (await usuarioAtual())!;
  const [{ data: n }, { data: cotacoes }, { data: eventos }, { data: bases }, { data: categorias }] = await Promise.all([
    sb.from("negociacoes").select("*").eq("id", id).maybeSingle(),
    sb.from("cotacoes").select("numero,token,status,plano_escolhido,valida_ate,created_at,retrato").eq("negociacao_id", id).order("numero", { ascending: false }),
    sb.from("eventos").select("tipo,detalhe,created_at").eq("negociacao_id", id).order("created_at", { ascending: false }).limit(30),
    sb.from("bases").select("id,nome").order("nome"),
    sb.from("categorias").select("id,nome"),
  ]);
  if (!n) notFound();
  const nomeCategoria = Object.fromEntries((categorias ?? []).map(c => [c.id, c.nome]));
  const hoje = hojeSP();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/negociacoes" className="inline-flex items-center h-10 -my-2 text-sm font-semibold text-tinta/55 hover:text-tinta">← Funil</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-tinta/50">Negociação nº {String(n.numero).padStart(5, "0")}</p>
            <h1 className="titulo">{n.cliente_nome}</h1>
            <span className={`chip mt-2 ${COR_ETAPA[n.etapa]}`}>{nomeEtapa(n.etapa)}</span>
            {n.etapa === "perdida" && n.motivo_perda && <span className="ml-2 text-sm text-tinta/60">{n.motivo_perda}</span>}
          </div>
          <EtapaControl id={n.id} etapa={n.etapa} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex justify-between"><h2 className="text-xs font-bold uppercase tracking-wide text-tinta/50">Cliente</h2><Link href={`/negociacoes/${n.id}/editar`} className="inline-flex items-center h-10 -my-2.5 text-sm font-semibold text-mar hover:underline">Editar dados</Link></div>
          <p className="mt-2 font-semibold">{n.cliente_nome}</p>
          <p className="text-sm text-tinta/70"><a className="inline-block py-1.5 hover:underline" href={`https://wa.me/55${n.cliente_celular}`} target="_blank">{celularBR(n.cliente_celular)}</a>{n.cliente_email && <> · {n.cliente_email}</>}</p>
        </div>
        <div className="card p-5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-tinta/50">Veículo</h2>
          <p className="mt-2 font-semibold">{n.marca} {n.modelo}</p>
          <p className="text-sm text-tinta/70">{NOME_TIPO[n.tipo]}{n.ano_modelo && ` · ${n.ano_modelo}`}{n.placa && ` · ${n.placa}`} · circula em {NOME_UF[n.uf] ?? n.uf}</p>
          <p className="text-sm mt-1">FIPE <b className="num">{brl(Number(n.valor_fipe_centavos))}</b></p>
        </div>
      </div>

      <Cotador negId={n.id} admin={u.papel === "admin"} hoje={hoje} bases={bases ?? []} baseAtual={n.base_id} nomeCategoria={nomeCategoria} />

      <section id="cotacoes" className="scroll-mt-20">
        <h2 className="text-xl font-extrabold mb-3">Cotações geradas</h2>
        {!cotacoes?.length ? <p className="card p-5 text-sm text-tinta/55">Nenhuma cotação gerada ainda. Escolha um plano acima e clique em “Gerar cotação”.</p> : (
          <div className="space-y-3">
            {cotacoes.map(c => {
              const r: any = c.retrato.resultado;
              const pl = r.status === "ok" ? r.planos.find((p: any) => p.selecionado) : null;
              const vencida = c.valida_ate && c.valida_ate < hoje;
              return (
                <div key={c.numero} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">Nº {String(c.numero).padStart(6, "0")} <span className="font-normal text-sm text-tinta/50">· {dataHoraBR(c.created_at)}</span></p>
                    <p className="text-sm text-tinta/70">{pl ? <>{pl.nome} · <span className="num">{brl(pl.mensalidade_final_centavos)}/mês</span> · válida até {dataBR(c.valida_ate)} {vencida && <span className="chip bg-alerta-claro text-alerta ml-1">vencida</span>}</> : <span className="text-alerta">Fora da tabela: {r.mensagem}</span>}</p>
                  </div>
                  <PropostaAcoes negId={n.id} numero={c.numero} token={c.token} celular={n.cliente_celular} cliente={n.cliente_nome} vendedor={u.nome} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-extrabold mb-3">Histórico</h2>
        <ol className="card p-5 space-y-3">
          {(eventos ?? []).map((e, i) => (
            <li key={i} className="flex gap-3 text-sm"><span className="mt-1.5 h-2 w-2 rounded-full bg-farol shrink-0" />
              <span><b>{{ criada: "Negociação criada", cotacao: "Cotação gerada", proposta_enviada: "Proposta enviada", etapa: "Mudou de etapa", editada: "Dados editados" }[e.tipo as string]}</b>{e.detalhe && <> · {e.detalhe}</>}<span className="block text-xs text-tinta/50">{dataHoraBR(e.created_at)}</span></span></li>
          ))}
        </ol>
      </section>
    </div>
  );
}
