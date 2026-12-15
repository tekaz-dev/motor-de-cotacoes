import Link from "next/link";
import { Logo } from "@/components/Logo";
export default function NotFound() {
  return <main className="min-h-dvh grid place-items-center p-6 text-center"><div><Logo /><h1 className="titulo mt-8">Página não encontrada</h1><p className="subtitulo mt-1">O link pode estar incompleto ou a proposta não existe mais.</p><Link href="/" className="btn-primario mt-6">Ir para o início</Link></div></main>;
}
