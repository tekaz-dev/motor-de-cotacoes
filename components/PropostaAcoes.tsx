"use client";
import { useState } from "react";
import { registrarEnvio } from "@/app/(app)/negociacoes/actions";

export function PropostaAcoes({ negId, numero, token, celular, cliente, vendedor }: { negId: string; numero: number; token: string; celular: string; cliente: string; vendedor: string }) {
  const [copiado, setCopiado] = useState(false);
  const link = () => `${window.location.origin}/p/${token}`;
  const copiar = async () => { await navigator.clipboard.writeText(link()); setCopiado(true); setTimeout(() => setCopiado(false), 2000); };
  const whatsapp = async () => {
    const primeiro = cliente.split(" ")[0];
    const texto = `Olá, ${primeiro}! Aqui é ${vendedor}, da Farolux Proteção Veicular. Segue a sua proposta nº ${String(numero).padStart(6, "0")}: ${link()}`;
    window.open(`https://wa.me/55${celular}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    await registrarEnvio(negId, numero);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`/p/${token}`} target="_blank" className="btn-sec btn-sm">Abrir proposta</a>
      <button onClick={copiar} className="btn-sec btn-sm">{copiado ? "Link copiado ✓" : "Copiar link"}</button>
      <button onClick={whatsapp} className="btn-sm btn bg-[#1FA855] text-white hover:brightness-95">Enviar no WhatsApp</button>
    </div>
  );
}
