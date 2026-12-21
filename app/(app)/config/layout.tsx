export const metadata = { title: "Configuração" };
import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/dados";

const SECOES = [["regionais", "Regionais"], ["bases", "Bases"], ["servicos", "Serviços"], ["adicionais", "Adicionais"], ["planos", "Planos"], ["tabelas", "Tabelas de preços"], ["usuarios", "Usuários"]];

export default async function ConfigLayout({ children }: { children: React.ReactNode }) {
  const u = await usuarioAtual();
  if (u?.papel !== "admin") redirect("/");
  return (
    <div>
      <h1 className="titulo">Configuração</h1>
      <nav className="mt-4 mb-6 -mx-4 px-4 flex gap-1 overflow-x-auto no-scrollbar border-b border-linha [mask-image:linear-gradient(to_right,#000_85%,transparent)] sm:[mask-image:none]">
        {SECOES.map(([id, nome]) => <Link key={id} href={`/config/${id}`} className="shrink-0 px-3 py-2 text-sm font-semibold text-tinta/60 hover:text-tinta border-b-2 border-transparent hover:border-farol">{nome}</Link>)}
      </nav>
      {children}
    </div>
  );
}
