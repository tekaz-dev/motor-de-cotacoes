"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONES: Record<string, React.ReactNode> = {
  inicio: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  funil: <path d="M3 4h18l-7 8v6l-4 2v-8z" />,
  nova: <path d="M12 5v14M5 12h14" />,
  cotacoes: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  config: <path d="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />,
};
export const Icone = ({ nome, className = "h-5 w-5" }: { nome: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{ICONES[nome]}</svg>
);

export function Nav({ admin, mobile = false }: { admin: boolean; mobile?: boolean }) {
  const path = usePathname();
  const itens = [
    { href: "/", nome: "Início", icone: "inicio", ativo: path === "/" },
    { href: "/negociacoes", nome: "Funil", icone: "funil", ativo: path.startsWith("/negociacoes") && path !== "/negociacoes/nova" },
    { href: "/negociacoes/nova", nome: mobile ? "Nova" : "Nova negociação", icone: "nova", ativo: path === "/negociacoes/nova" },
    { href: "/cotacoes", nome: "Cotações", icone: "cotacoes", ativo: path.startsWith("/cotacoes") },
    ...(admin ? [{ href: "/config", nome: "Configuração", icone: "config", ativo: path.startsWith("/config") }] : []),
  ];
  if (mobile)
    return (
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-noite/95 backdrop-blur border-t border-linha grid pb-[env(safe-area-inset-bottom)]" style={{ gridTemplateColumns: `repeat(${itens.length},1fr)` }}>
        {itens.map(i => (
          <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${i.ativo ? "text-tinta" : "text-tinta/45"}`}>
            <span className={`grid place-items-center h-7 w-12 rounded-full ${i.ativo ? "bg-farol-claro" : ""}`}><Icone nome={i.icone} /></span>{i.nome === "Configuração" ? "Config." : i.nome}
          </Link>
        ))}
      </nav>
    );
  return (
    <nav className="space-y-1">
      {itens.map(i => (
        <Link key={i.href} href={i.href} className={`flex items-center gap-3 rounded-xl px-3 h-10 text-sm font-semibold transition ${i.ativo ? "bg-tinta/10 text-tinta" : "text-tinta/60 hover:text-tinta hover:bg-tinta/5"}`}>
          <Icone nome={i.icone} className={`h-5 w-5 ${i.ativo ? "text-farol" : ""}`} />{i.nome}
        </Link>
      ))}
    </nav>
  );
}
