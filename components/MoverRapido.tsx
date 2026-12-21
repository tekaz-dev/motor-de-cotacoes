"use client";
import { useTransition } from "react";
import { moverEtapa } from "@/app/(app)/negociacoes/actions";
import { ETAPAS } from "@/lib/format";

export function MoverRapido({ id, etapa }: { id: string; etapa: string }) {
  const [pend, start] = useTransition();
  const i = ETAPAS.findIndex(e => e.id === etapa);
  const ant = ETAPAS[i - 1], prox = etapa === "venda" || etapa === "perdida" ? null : ETAPAS[i + 1];
  const mover = (e: string) => start(async () => { await moverEtapa(id, e); });
  return (
    <div className={`flex flex-wrap gap-1 ${pend ? "opacity-50" : ""}`}>
      {ant && etapa !== "perdida" && <button disabled={pend} onClick={() => mover(ant.id)} title={`Voltar para ${ant.nome}`} className="btn-ghost btn-sm h-9 sm:h-7 px-2.5 sm:px-2 text-xs">←</button>}
      {etapa === "perdida" && <button disabled={pend} onClick={() => mover("em_negociacao")} className="btn-ghost btn-sm h-9 sm:h-7 px-2.5 sm:px-2 text-xs">Reabrir</button>}
      {prox && <button disabled={pend} onClick={() => mover(prox.id)} className="btn-ghost btn-sm h-9 sm:h-7 px-2.5 sm:px-2 text-xs">{prox.nome} →</button>}
      {etapa !== "venda" && etapa !== "perdida" && <button disabled={pend} onClick={() => mover("perdida")} className="btn-ghost btn-sm h-9 sm:h-7 px-2.5 sm:px-2 text-xs text-alerta">Perdida</button>}
    </div>
  );
}
