"use client";
import { useActionState } from "react";
import { entrar } from "./actions";
import { Logo } from "@/components/Logo";

export default function Login() {
  const [estado, acao, pendente] = useActionState(entrar, null);
  return (
    <main className="min-h-dvh grid lg:grid-cols-2">
      <section className="hidden lg:flex flex-col justify-between bg-noite border-r border-linha p-12 relative overflow-hidden">
        <div className="relative z-10"><Logo /></div>
        <div aria-hidden className="pointer-events-none absolute left-[78px] top-[50px] h-[420px] w-[900px] bg-gradient-to-r from-farol/30 via-farol/8 to-transparent [clip-path:polygon(0_2%,100%_0,100%_55%,0_5%)]" />
        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight text-tinta">Do primeiro contato à proposta, sem sair do fluxo.</h1>
          <p className="mt-4 text-tinta/65">Cadastre o cliente, cote com a tabela vigente e envie a proposta pelo WhatsApp em poucos minutos.</p>
        </div>
        <p className="relative text-xs text-tinta/40">Farolux Proteção Veicular · motor de cotações</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form action={acao} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden mb-8"><Logo /></div>
          <div>
            <h2 className="titulo">Entrar</h2>
            <p className="subtitulo mt-1">Use o acesso que você recebeu.</p>
          </div>
          <div><label className="rotulo" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required className="campo" /></div>
          <div><label className="rotulo" htmlFor="senha">Senha</label><input id="senha" name="senha" type="password" autoComplete="current-password" required className="campo" /></div>
          {estado?.erro && <p className="text-sm text-alerta bg-alerta-claro rounded-lg px-3 py-2">{estado.erro}</p>}
          <button className="btn-primario w-full" disabled={pendente}>{pendente ? "Entrando…" : "Entrar"}</button>
        </form>
      </section>
    </main>
  );
}
