import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/dados";
import { Logo } from "@/components/Logo";
import { Nav } from "@/components/Nav";
import { sair } from "@/app/login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await usuarioAtual();
  if (!u || !u.ativo) redirect("/login");
  const admin = u.papel === "admin";
  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-noite border-r border-linha p-5">
        <div className="mb-8"><Logo /></div>
        <Nav admin={admin} />
        <div className="mt-auto rounded-xl bg-cartao border border-linha p-3">
          <p className="text-sm font-semibold text-tinta truncate">{u.nome}</p>
          <p className="text-xs text-tinta/50">{admin ? "Administrador" : "Vendedor"}</p>
          <form action={sair}><button className="mt-2 text-xs font-semibold text-farol hover:underline cursor-pointer">Sair</button></form>
        </div>
      </aside>
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-noite/90 backdrop-blur border-b border-linha px-4 h-14 pt-[env(safe-area-inset-top)] box-content">
        <Logo sub={false} />
        <form action={sair}><button className="btn-ghost btn-sm">Sair</button></form>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8 pb-28 lg:pb-10">{children}</main>
      <Nav admin={admin} mobile />
    </div>
  );
}
