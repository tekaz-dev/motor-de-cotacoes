"use client";
export function BotaoImprimir() {
  return <button onClick={() => window.print()} className="btn-sec btn-sm print:hidden">Salvar em PDF</button>;
}
