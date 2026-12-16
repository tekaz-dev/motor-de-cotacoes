import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { supabaseAnon } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { brl, celularBR, dataBR, hojeSP, NOME_UF } from "@/lib/format";

export const metadata: Metadata = { title: "Sua proposta", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Proposta({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const { data, error } = await supabaseAnon().rpc("proposta_publica", { p_token: token });
  if (error || !data) notFound();
  const { numero, valida_ate, retrato: r } = data as any;
  const res = r.resultado;
  const num = String(numero).padStart(6, "0");
  const vencida = valida_ate && valida_ate < hojeSP();
  const planos = res.status === "ok" ? [...res.planos].sort((a: any, b: any) => Number(b.selecionado) - Number(a.selecionado)) : [];
  const wpp = r.vendedor?.whatsapp ? `https://wa.me/55${r.vendedor.whatsapp}?text=${encodeURIComponent(`Olá! Vi a proposta nº ${num} e quero seguir.`)}` : null;

  return (
    <main className="min-h-dvh bg-noite py-0 sm:py-10 print:bg-papel print:py-0">
      <article className="mx-auto max-w-3xl bg-cartao sm:rounded-3xl border border-linha shadow-2xl shadow-black/40 overflow-hidden print:shadow-none">
        <header className="relative bg-noite text-tinta border-b border-linha px-6 sm:px-10 pt-8 pb-10 overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute left-[56px] top-[26px] h-72 w-[760px] bg-gradient-to-r from-farol/25 via-farol/6 to-transparent [clip-path:polygon(0_3%,100%_0,100%_60%,0_7%)] print:hidden" />
          <div className="relative flex items-start justify-between gap-4">
            <span className="relative z-10"><Logo /></span>
            <div className="text-right text-xs"><p className="text-tinta/55">Proposta</p><p className="text-lg font-extrabold num">nº {num}</p></div>
          </div>
          <p className="relative mt-8 text-tinta/65 text-sm">Proposta de proteção veicular para</p>
          <h1 className="relative text-3xl sm:text-4xl font-extrabold tracking-tight">{r.cliente.nome}</h1>
          <p className="relative mt-2 text-sm text-tinta/65">Emitida em {dataBR(r.data)} · {valida_ate ? <>válida até <b className="text-farol">{dataBR(valida_ate)}</b></> : "sem validade"}</p>
        </header>

        {vencida && <p className="bg-alerta-claro text-alerta text-sm font-semibold px-6 sm:px-10 py-3">Esta proposta venceu em {dataBR(valida_ate)}. Fale com o seu consultor para receber valores atualizados.</p>}

        <section className="px-6 sm:px-10 py-8 grid grid-cols-2 gap-x-6 gap-y-5 border-b border-linha">
          <Info rotulo="Veículo" valor={`${r.veiculo.marca} ${r.veiculo.modelo}`} extra={[r.veiculo.ano_modelo, r.veiculo.placa].filter(Boolean).join(" · ")} largo />
          <Info rotulo="Valor FIPE" valor={brl(r.veiculo.valor_fipe_centavos)} />
          <Info rotulo="Circula em" valor={NOME_UF[r.veiculo.uf] ?? r.veiculo.uf ?? "—"} />
          {res.status === "ok" && <>
            <Info rotulo="Adesão (paga uma vez)" valor={brl(res.adesao_final_centavos)} />
            <Info rotulo="Participação em evento" valor={brl(res.participacao.valor_centavos)} extra={res.participacao.bps ? `${res.participacao.bps / 100}% da FIPE` : "valor fixo"} />
          </>}
        </section>

        {res.status !== "ok" ? (
          <section className="px-6 sm:px-10 py-10">
            <p className="text-lg font-bold">Ainda não temos um plano para esse veículo.</p>
            <p className="text-tinta/65 mt-1">{res.mensagem}{res.teto_centavos ? ` (teto ${brl(res.teto_centavos)})` : ""}{res.cobre_desde ? ` (a partir de ${res.cobre_desde})` : ""}. Fale com o seu consultor para ver alternativas.</p>
          </section>
        ) : (
          <section className="px-6 sm:px-10 py-8 space-y-5">
            <h2 className="text-xs font-bold uppercase tracking-[.14em] text-tinta/50">{planos.length > 1 ? "Planos" : "Plano"}</h2>
            {planos.map((p: any) => (
              <div key={p.plano} className={`rounded-2xl border p-5 sm:p-6 break-inside-avoid ${p.selecionado ? "border-farol ring-1 ring-farol/40 bg-farol-claro/40" : "border-linha"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    {p.selecionado && <span className="chip bg-farol text-noite mb-2">Escolhido por você</span>}
                    <h3 className="text-2xl font-extrabold">{p.nome}</h3>
                    <p className="text-sm text-tinta/60">{p.descricao}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-extrabold num">{brl(p.mensalidade_final_centavos)}<span className="text-sm font-semibold text-tinta/50">/mês</span></p>
                    {p.mensalidade_final_centavos !== p.mensalidade_original_centavos && <p className="text-xs text-tinta/55 num">{p.adicionais_centavos ? `inclui ${brl(p.adicionais_centavos)} de adicionais` : ""}{p.adicionais_centavos && p.cupom_pct ? " · " : ""}{p.cupom_pct ? `${p.cupom_pct}% de desconto` : ""}</p>}
                    {p.adesao_final_centavos !== res.adesao_final_centavos && <p className="text-xs text-tinta/55 num">adesão {brl(p.adesao_final_centavos)}</p>}
                  </div>
                </div>
                <ul className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {p.servicos.map((s: string) => <li key={s} className="flex gap-2"><span className="text-mar font-bold">✓</span><span>{s}</span></li>)}
                  {p.adicionais_oferecidos.filter((a: any) => a.marcado).map((a: any) => <li key={a.id} className="flex gap-2 font-semibold"><span className="text-farol">＋</span><span>{a.nome}</span></li>)}
                </ul>
              </div>
            ))}
            {res.cobra_rastreador && <p className="text-sm text-tinta/70">Para esse veículo é necessária a instalação de rastreador.</p>}
          </section>
        )}

        <section className="mx-6 sm:mx-10 mb-8 rounded-2xl bg-papel border border-linha p-5 flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs text-tinta/50">Seu consultor</p><p className="font-bold">{r.vendedor.nome}</p>{r.vendedor.whatsapp && <p className="text-sm text-tinta/65">{celularBR(r.vendedor.whatsapp)}</p>}</div>
          <div className="flex gap-2 print:hidden">
            {wpp && <a href={wpp} target="_blank" className="btn bg-[#1FA855] text-white">Falar no WhatsApp</a>}
            <BotaoImprimir />
          </div>
        </section>

        <footer className="px-6 sm:px-10 pb-8 text-[11px] leading-relaxed text-tinta/45">
          Mensalidade, adesão e participação calculadas pela {r.tabela.nome}, regional {r.regional.nome}, em {dataBR(r.data)}. Valores válidos até a data indicada.
          A participação é o valor pago pelo associado em caso de evento (colisão, roubo, furto). Farolux Proteção Veicular é uma marca fictícia criada para o teste prático.
        </footer>
      </article>
    </main>
  );
}

function Info({ rotulo, valor, extra, largo }: { rotulo: string; valor: string; extra?: string; largo?: boolean }) {
  return (
    <div className={largo ? "col-span-2" : ""}>
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-tinta/45">{rotulo}</p>
      <p className="font-bold mt-0.5 num">{valor}</p>
      {extra && <p className="text-xs text-tinta/55">{extra}</p>}
    </div>
  );
}
