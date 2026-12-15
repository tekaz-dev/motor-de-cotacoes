import Link from "next/link";
const ITENS = [
  ["regionais", "Regionais", "Os estados de cada regional. Cada estado fica em uma só."],
  ["bases", "Bases", "Equipes de vendas e as regionais que cada uma atende."],
  ["servicos", "Serviços", "O catálogo de coberturas e assistências."],
  ["adicionais", "Adicionais", "Serviços extras com preço próprio, que somam na mensalidade."],
  ["planos", "Planos", "O que cada plano inclui em cada regional e os adicionais que oferece."],
  ["tabelas", "Tabelas de preços", "Vigência, adesão e os valores de cada faixa FIPE."],
  ["usuarios", "Usuários", "Quem acessa, com qual perfil e de qual base."],
];
export default function Config() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ITENS.map(([id, t, s]) => <Link key={id} href={`/config/${id}`} className="card p-5 hover:border-tinta/30 transition"><p className="font-bold">{t}</p><p className="text-sm text-tinta/60 mt-1">{s}</p></Link>)}
    </div>
  );
}
