"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { gerarCotacao, simular, type Ajustes } from "@/app/(app)/negociacoes/actions";
import type { Resultado } from "@/lib/engine/types";
import { brl, dataBR, dinheiroInput, parseDinheiro } from "@/lib/format";

const MOTIVO_TXT: Record<string, string> = {
  acima_do_teto: "O valor FIPE passa do teto da categoria. Não existe cotar pelo teto.",
  nao_coberto: "Esse modelo não está na lista de veículos da tabela vigente.",
  ano_nao_coberto: "O ano do veículo é anterior ao que a tabela cobre para essa marca.",
  sem_faixa: "Essa categoria não tem faixa de preço na tabela vigente.",
};

export function Cotador({ negId, admin, hoje, bases, baseAtual, nomeCategoria }: {
  negId: string; admin: boolean; hoje: string; bases: { id: string; nome: string }[]; baseAtual: string; nomeCategoria: Record<string, string>;
}) {
  const router = useRouter();
  const [aj, setAj] = useState<Ajustes>({ plano: null, adicionais: {}, adesoes: {}, cupom_pct: null, data: hoje, base: baseAtual });
  const [adesaoTxt, setAdesaoTxt] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(true);
  const [gerando, startGerar] = useTransition();
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [aberto, setAberto] = useState<Record<string, boolean>>({});
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current; setCalculando(true);
    const t = setTimeout(async () => {
      const r = await simular(negId, aj);
      if (id === seq.current) { setRes(r); setCalculando(false); }
    }, 200);
    return () => clearTimeout(t);
  }, [aj, negId]);

  const toggleAd = (plano: string, ad: string) => setAj(a => {
    const atual = new Set(a.adicionais?.[plano] ?? []);
    atual.has(ad) ? atual.delete(ad) : atual.add(ad);
    return { ...a, adicionais: { ...a.adicionais, [plano]: [...atual] } };
  });
  const mudarAdesao = (plano: string, txt: string) => {
    setAdesaoTxt(s => ({ ...s, [plano]: txt }));
    const v = parseDinheiro(txt);
    setAj(a => { const ad = { ...a.adesoes }; if (txt.trim() === "" || v == null) delete ad[plano]; else ad[plano] = v; return { ...a, adesoes: ad }; });
  };
  const gerar = () => startGerar(async () => {
    setMsg(null);
    const r = await gerarCotacao(negId, aj);
    if (r.erro) setMsg({ tipo: "erro", texto: r.erro });
    else {
      setMsg({ tipo: "ok", texto: `Cotação nº ${String(r.numero).padStart(6, "0")} gerada. A proposta está pronta logo abaixo.` });
      router.refresh();
      setTimeout(() => document.getElementById("cotacoes")?.scrollIntoView({ behavior: "smooth" }), 400);
    }
  });

  const ok = res?.status === "ok" ? res : null;
  const escolhido = ok?.planos.find(p => p.plano === aj.plano);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-extrabold">Cotar</h2><p className="subtitulo">Escolha o plano, marque adicionais e gere a cotação.</p></div>
        {admin && (
          <div className="flex flex-wrap gap-2">
            <label className="text-xs font-semibold text-tinta/60">Data da cotação
              <input type="date" className="campo-sm block mt-1 w-40" value={aj.data} onChange={e => setAj(a => ({ ...a, data: e.target.value }))} /></label>
            <label className="text-xs font-semibold text-tinta/60">Base
              <select className="campo-sm block mt-1 w-48" value={aj.base} onChange={e => setAj(a => ({ ...a, base: e.target.value }))}>{bases.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></label>
          </div>
        )}
      </div>

      {!res && <div className="card p-8 text-center text-tinta/50">Calculando…</div>}

      {res?.status === "erro" && (
        <div className="card border-alerta/30 bg-alerta-claro p-5">
          <p className="font-bold text-alerta">Não dá pra cotar</p>
          <p className="text-sm mt-1">{res.mensagem}</p>
          <p className="text-xs mt-2 text-tinta/60">Corrija os dados da negociação em “Editar dados” e a cotação é refeita na hora.</p>
        </div>
      )}

      {res?.status === "fora_da_tabela" && (
        <div className="card p-5 sm:p-6">
          <span className="chip bg-alerta-claro text-alerta">Fora da tabela</span>
          <p className="mt-3 text-lg font-bold">{res.motivo === "ano_nao_coberto" && res.cobre_desde ? `Ano não coberto: a tabela cobre a partir de ${res.cobre_desde}` : res.mensagem}</p>
          <p className="text-sm text-tinta/65 mt-1">{MOTIVO_TXT[res.motivo]}{res.teto_centavos ? ` Teto da categoria: ${brl(res.teto_centavos)}.` : ""}</p>
          <p className="text-xs text-tinta/50 mt-3">Tabela {res.tabela}{res.categoria ? ` · categoria ${nomeCategoria[res.categoria] ?? res.categoria}` : ""}</p>
          <button onClick={gerar} disabled={gerando} className="btn-primario mt-4">{gerando ? "Gravando…" : "Gravar cotação fora da tabela"}</button>
        </div>
      )}

      {ok && (
        <>
          <div className="card p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-xs text-tinta/50">Categoria</p><p className="font-semibold">{nomeCategoria[ok.categoria] ?? ok.categoria}</p></div>
            <div><p className="text-xs text-tinta/50">Adesão de tabela</p><p className="font-semibold num">{brl(ok.planos[0].adesao_original_centavos)}</p></div>
            <div><p className="text-xs text-tinta/50">Participação em evento</p><p className="font-semibold num">{brl(ok.participacao.valor_centavos)}{ok.participacao.bps ? <span className="text-tinta/50 font-normal"> · {ok.participacao.bps / 100}% FIPE</span> : null}</p></div>
            <div><p className="text-xs text-tinta/50">Faixa FIPE</p><p className="font-semibold num">{brl(ok.faixa[0])} a {brl(ok.faixa[1])}</p></div>
            <p className="col-span-full text-xs text-tinta/50">Tabela {ok.tabela} · {ok.cobra_rastreador ? <b className="text-tinta">exige rastreador</b> : "sem rastreador obrigatório"} · válida até {dataBR(ok.valida_ate)}</p>
          </div>

          <div className={`grid gap-4 ${ok.planos.length > 1 ? "md:grid-cols-2" : "md:grid-cols-2"} ${calculando ? "opacity-70" : ""} transition`}>
            {ok.planos.map(p => {
              const sel = aj.plano === p.plano;
              const lista = aberto[p.plano] ? p.servicos : p.servicos.slice(0, 6);
              return (
                <article key={p.plano} className={`card p-5 flex flex-col ${sel ? "ring-2 ring-farol border-farol" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div><h3 className="text-lg font-extrabold">{p.nome}</h3><p className="text-sm text-tinta/60">{p.descricao}</p></div>
                    {sel && <span className="chip bg-farol text-noite">Escolhido</span>}
                  </div>
                  <div className="mt-4">
                    {p.mensalidade_final_centavos !== p.mensalidade_original_centavos && <p className="text-xs text-tinta/50 num">tabela {brl(p.mensalidade_original_centavos)}{p.adicionais_centavos ? ` + adicionais ${brl(p.adicionais_centavos)}` : ""}{p.cupom_pct ? ` − ${p.cupom_pct}%` : ""}</p>}
                    <p className="text-3xl font-extrabold num">{brl(p.mensalidade_final_centavos)}<span className="text-sm font-semibold text-tinta/50">/mês</span></p>
                    <p className="text-sm text-tinta/60 num">Adesão {brl(p.adesao_final_centavos)}{p.adesao_final_centavos !== p.adesao_original_centavos && <span className="line-through ml-1 text-tinta/40">{brl(p.adesao_original_centavos)}</span>}</p>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {lista.map(s => <li key={s} className="flex gap-2"><span className="text-mar mt-0.5">✓</span><span>{s}</span></li>)}
                  </ul>
                  {p.servicos.length > 6 && <button type="button" onClick={() => setAberto(a => ({ ...a, [p.plano]: !a[p.plano] }))} className="mt-2 self-start text-sm font-semibold text-mar hover:underline cursor-pointer">{aberto[p.plano] ? "Mostrar menos" : `+ ver os ${p.servicos.length} serviços`}</button>}
                  {p.adicionais_oferecidos.length > 0 && (
                    <fieldset className="mt-4 border-t border-linha pt-3">
                      <legend className="text-xs font-bold uppercase tracking-wide text-tinta/50 mb-2">Adicionais</legend>
                      {p.adicionais_oferecidos.map(a => (
                        <label key={a.id} className="flex items-center justify-between gap-2 py-1 text-sm cursor-pointer">
                          <span className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-tinta" checked={a.marcado} onChange={() => toggleAd(p.plano, a.id)} />{a.nome}</span>
                          <span className="num text-tinta/60">{a.preco_centavos ? `+ ${brl(a.preco_centavos)}` : "grátis"}</span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <div className="mt-3">
                    <label className="text-xs font-semibold text-tinta/60" htmlFor={`ad-${p.plano}`}>Adesão combinada (opcional)</label>
                    <input id={`ad-${p.plano}`} inputMode="decimal" className="campo-sm mt-1 num" placeholder={dinheiroInput(p.adesao_original_centavos)} value={adesaoTxt[p.plano] ?? ""} onChange={e => mudarAdesao(p.plano, e.target.value)} />
                  </div>
                  <button type="button" onClick={() => setAj(a => ({ ...a, plano: sel ? null : p.plano }))} className={`mt-4 ${sel ? "btn-sec" : "btn-primario"}`}>{sel ? "Desmarcar" : "Escolher este plano"}</button>
                </article>
              );
            })}
          </div>

          <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 z-20 card shadow-lg shadow-black/40 p-3 sm:p-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">Cupom
              <select className="campo-sm w-24" value={aj.cupom_pct ?? ""} onChange={e => setAj(a => ({ ...a, cupom_pct: e.target.value ? Number(e.target.value) : null }))}>
                <option value="">—</option><option value="5">5%</option><option value="10">10%</option><option value="15">15%</option>
              </select></label>
            <div className="basis-full sm:basis-auto sm:flex-1 sm:min-w-40 text-[13px] sm:text-sm order-first sm:order-none truncate">
              {escolhido ? <><b>{escolhido.nome}</b> · <span className="num">{brl(escolhido.mensalidade_final_centavos)}/mês</span> · adesão <span className="num">{brl(escolhido.adesao_final_centavos)}</span></> : <span className="text-tinta/55">Escolha um plano para gerar a cotação</span>}
            </div>
            <button onClick={gerar} disabled={!escolhido || gerando || calculando} className="btn-farol flex-1 sm:flex-none">{gerando ? "Gerando…" : "Gerar cotação"}</button>
          </div>
        </>
      )}
      {msg && <p className={`text-sm rounded-lg px-3 py-2 ${msg.tipo === "ok" ? "bg-mar-claro text-mar" : "bg-alerta-claro text-alerta"}`}>{msg.texto}</p>}
    </section>
  );
}
