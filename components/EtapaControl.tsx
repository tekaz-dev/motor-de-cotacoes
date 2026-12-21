"use client";
import { useState, useTransition } from "react";
import { moverEtapa } from "@/app/(app)/negociacoes/actions";
import { ETAPAS } from "@/lib/format";

export function EtapaControl({ id, etapa }: { id: string; etapa: string }) {
  const [nova, setNova] = useState(etapa);
  const [motivo, setMotivo] = useState("");
  const [pend, start] = useTransition();
  const [erro, setErro] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <select aria-label="Etapa do funil" className="campo-sm flex-1 sm:flex-none sm:w-44" value={nova} onChange={e => setNova(e.target.value)}>
        {ETAPAS.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
      </select>
      {nova === "perdida" && <input className="campo-sm basis-full sm:basis-auto sm:w-52 order-last sm:order-none" placeholder="Motivo da perda" value={motivo} onChange={e => setMotivo(e.target.value)} />}
      <button className="btn-primario btn-sm" disabled={pend || nova === etapa} onClick={() => start(async () => { const r = await moverEtapa(id, nova, motivo); setErro(r?.erro ?? ""); })}>{pend ? "Movendo…" : "Mover"}</button>
      {erro && <span className="text-xs text-alerta">{erro}</span>}
    </div>
  );
}
