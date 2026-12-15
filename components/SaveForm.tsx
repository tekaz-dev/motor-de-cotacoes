"use client";
import { startTransition, useActionState } from "react";

export type Estado = { ok?: string; erro?: string } | null;
export function SaveForm({ acao, children, botao = "Salvar", className = "", compacto = false }: {
  acao: (s: Estado, fd: FormData) => Promise<Estado>; children: React.ReactNode; botao?: string; className?: string; compacto?: boolean;
}) {
  const [estado, enviar, pend] = useActionState(acao, null);
  return (
    <form className={className} onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => enviar(fd)); }}>
      {children}
      <div className={`flex items-center gap-3 ${compacto ? "" : "mt-4"}`}>
        <button className={compacto ? "btn-primario btn-sm" : "btn-primario"} disabled={pend}>{pend ? "Salvando…" : botao}</button>
        {estado?.ok && <span className="text-xs font-semibold text-mar">{estado.ok}</span>}
        {estado?.erro && <span className="text-xs font-semibold text-alerta">{estado.erro}</span>}
      </div>
    </form>
  );
}
