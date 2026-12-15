import type {
  CodigoErro, Dados, Entrada, GetLista, MotivoFora, PlanoCotado, Resultado, ResultadoErro,
  ResultadoFora, Tabela,
} from "./types";

export const MENSAGENS_ERRO: Record<CodigoErro, string> = {
  uf_sem_regional: "Esse estado não pertence a nenhuma regional",
  uf_obrigatoria: "Escolha o estado de circulação",
  regional_fora_da_base: "A sua base não atende a regional desse estado",
  base_inexistente: "Base não encontrada",
  sem_tabela_vigente: "Não há tabela de preços vigente nessa data",
  sem_plano_na_faixa: "Nenhum plano tem preço nessa faixa",
  plano_indisponivel: "O plano escolhido não está disponível para esse veículo",
  adicionais_conflitantes: "Há adicionais que não podem ir juntos",
  entrada_invalida: "Dados da cotação inválidos",
};
export const MENSAGENS_FORA: Record<MotivoFora, string> = {
  nao_coberto: "Sem plano disponível para esse veículo",
  ano_nao_coberto: "Ano do veículo não coberto",
  sem_faixa: "Categoria sem faixa de preço na tabela",
  acima_do_teto: "Valor FIPE acima do teto da categoria",
};

const CATEGORIAS_POR_TIPO: Record<string, string[]> = {
  carro: ["carro", "importado", "caminhonete_especial", "van"],
  moto: ["moto"],
  caminhao: ["caminhao"],
};
const CUPONS = [5, 10, 15];

/** R7: sem acento, maiúscula, só letras e números. */
export function normalizar(s: string): string {
  return (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** R17: divisão inteira arredondando meio centavo pra cima (valores não negativos). */
export function divArred(numerador: number, divisor: number): number {
  return Math.floor((2 * numerador + divisor) / (2 * divisor));
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(data + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const erro = (c: CodigoErro, mensagem?: string): ResultadoErro => ({ status: "erro", erro: c, mensagem: mensagem ?? MENSAGENS_ERRO[c] });
const ehInteiro = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

/** R4 */
export function tabelaVigente(tabelas: Tabela[], regional: string, data: string): Tabela | null {
  const ok = tabelas.filter(t => t.regional === regional && t.vigente_de <= data && (!t.vigente_ate || data <= t.vigente_ate));
  ok.sort((a, b) => (a.vigente_de < b.vigente_de ? 1 : -1));
  return ok[0] ?? null;
}

/** R8: procura o veículo nas categorias possíveis. */
export function acharCategoria(
  lista: Record<string, { marca: string; ano_minimo: number | null; familias: string[]; versoes: string[] }[]>,
  categorias: string[], desempate: Record<string, number>, marca: string, modelo: string,
): { categoria: string; ano_minimo: number | null } | null {
  const m = normalizar(marca), mod = normalizar(modelo);
  if (!m || !mod) return null;
  let melhor: { categoria: string; ano_minimo: number | null; peso: number; d: number } | null = null;
  for (const cat of categorias) {
    for (const entrada of lista[cat] ?? []) {
      if (normalizar(entrada.marca) !== m) continue;
      let peso = -1;
      if (entrada.versoes.some(v => normalizar(v) === mod)) peso = Number.MAX_SAFE_INTEGER; // versão vence família
      else for (const f of entrada.familias) {
        const nf = normalizar(f);
        if (nf && mod.startsWith(nf) && nf.length > peso) peso = nf.length;
      }
      if (peso < 0) continue;
      const d = desempate[cat] ?? 99;
      if (!melhor || peso > melhor.peso || (peso === melhor.peso && d < melhor.d))
        melhor = { categoria: cat, ano_minimo: entrada.ano_minimo, peso, d };
    }
  }
  return melhor && { categoria: melhor.categoria, ano_minimo: melhor.ano_minimo };
}

export async function cotar(e: Entrada, dados: Dados, getLista: GetLista): Promise<Resultado> {
  // validação de entrada
  if (!e || typeof e.data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.data) || isNaN(Date.parse(e.data)))
    return erro("entrada_invalida", "Data da cotação inválida");
  if (!CATEGORIAS_POR_TIPO[e.tipo]) return erro("entrada_invalida", "Tipo de veículo inválido");
  if (!ehInteiro(e.valor_fipe_centavos) || e.valor_fipe_centavos < 0) return erro("entrada_invalida", "Valor FIPE inválido");
  const cupom = e.cupom_pct ?? null;
  if (cupom !== null && !CUPONS.includes(cupom)) return erro("entrada_invalida", "Cupom deve ser 5, 10 ou 15%");
  if (e.ano_modelo != null && !ehInteiro(e.ano_modelo)) return erro("entrada_invalida", "Ano inválido");
  for (const v of Object.values(e.adesoes ?? {}))
    if (!ehInteiro(v) || v < 0) return erro("entrada_invalida", "Adesão combinada deve ser um valor de zero pra cima");

  // R3 base, R1/R2 regional
  const base = dados.bases.find(b => b.id === e.base);
  if (!base) return erro("base_inexistente");
  let regional: string;
  const uf = (e.uf ?? "").trim().toUpperCase();
  if (uf) {
    const r = dados.regionais.find(r => r.ufs.map(u => u.toUpperCase()).includes(uf));
    if (!r) return erro("uf_sem_regional");
    regional = r.id;
  } else {
    if (base.regionais.length !== 1) return erro("uf_obrigatoria");
    regional = base.regionais[0];
  }
  if (!base.regionais.includes(regional)) return erro("regional_fora_da_base");

  // R4 tabela
  const tabela = tabelaVigente(dados.tabelas, regional, e.data);
  if (!tabela) return erro("sem_tabela_vigente");

  const fora = (motivo: MotivoFora, categoria: string | null, extra: Partial<ResultadoFora> = {}): ResultadoFora => ({
    status: "fora_da_tabela", regional, tabela: tabela.id, categoria, motivo,
    mensagem: MENSAGENS_FORA[motivo], teto_centavos: null, cobre_desde: null, ...extra,
  });

  // R5–R9 categoria
  let categoria: string;
  if (e.tipo === "caminhao") categoria = "caminhao";
  else {
    const lista = await getLista(tabela.lista_de_veiculos);
    const desempate = Object.fromEntries(dados.categorias.map(c => [c.id, c.desempate]));
    const achou = lista ? acharCategoria(lista, CATEGORIAS_POR_TIPO[e.tipo], desempate, e.marca, e.modelo) : null;
    if (!achou) return fora("nao_coberto", null);
    categoria = achou.categoria;
    if (achou.ano_minimo != null && e.ano_modelo != null && e.ano_modelo < achou.ano_minimo)
      return fora("ano_nao_coberto", categoria, { cobre_desde: achou.ano_minimo, mensagem: `Ano não coberto: cobre a partir de ${achou.ano_minimo}` });
  }

  // R10–R11 faixa e teto
  const faixas = tabela.faixas.filter(f => f.categoria === categoria);
  if (!faixas.length) return fora("sem_faixa", categoria);
  const teto = Math.max(...faixas.map(f => f.fipe_ate_centavos));
  const valor = e.valor_fipe_centavos;
  if (valor > teto) return fora("acima_do_teto", categoria, { teto_centavos: teto });
  const faixa = faixas.find(f => f.fipe_de_centavos <= valor && valor <= f.fipe_ate_centavos);
  if (!faixa) return fora("sem_faixa", categoria);

  // R12–R13 planos
  const planos = dados.planos
    .filter(p => faixa.mensalidades[p.id] != null && p.regionais.includes(regional) && p.composicao[regional])
    .sort((a, b) => a.ordem - b.ordem);
  if (!planos.length) return erro("sem_plano_na_faixa");
  if (e.plano && !planos.some(p => p.id === e.plano)) return erro("plano_indisponivel");

  // R14–R15
  const adesaoTabela = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;
  const part = faixa.participacao;
  const participacao = part.tipo === "fixa"
    ? { tipo: "fixa" as const, bps: null, valor_centavos: part.centavos }
    : { tipo: "percentual" as const, bps: part.bps, valor_centavos: divArred(valor * part.bps, 10000) };

  const servPorId = new Map(dados.servicos.map(s => [s.id, s]));
  const adPorId = new Map(dados.adicionais.map(a => [a.id, a]));

  const cotados: PlanoCotado[] = [];
  for (const p of planos) {
    const comp = p.composicao[regional];
    // R18
    const servicos = comp.servicos.map(s => {
      const nome = servPorId.get(s.servico)?.nome ?? s.servico;
      return s.detalhe ? `${nome} — ${s.detalhe}` : nome;
    });
    // R19–R21
    const pedidos = new Set(e.adicionais?.[p.id] ?? []);
    const oferecidos = comp.adicionais.map(a => ({
      id: a.adicional, nome: adPorId.get(a.adicional)?.nome ?? a.adicional, preco_centavos: a.preco_centavos,
      marcado: pedidos.has(a.adicional), conflita_com: adPorId.get(a.adicional)?.conflita_com ?? [],
    }));
    const marcados = oferecidos.filter(a => a.marcado);
    for (const a of marcados)
      for (const b of marcados)
        if (a.id !== b.id && (a.conflita_com.includes(b.id) || b.conflita_com.includes(a.id)))
          return erro("adicionais_conflitantes", `"${a.nome}" não pode ir junto com "${b.nome}"`);
    const adicionaisCentavos = marcados.reduce((s, a) => s + a.preco_centavos, 0);
    // R20, R22, R24
    const original = faixa.mensalidades[p.id] as number;
    const bruto = original + adicionaisCentavos;
    const final = cupom ? divArred(bruto * (100 - cupom), 100) : bruto;
    // R23
    const combinada = e.adesoes?.[p.id];
    cotados.push({
      plano: p.id, nome: p.nome, descricao: p.descricao, selecionado: e.plano === p.id,
      servicos, qtd_servicos: servicos.length, adicionais_oferecidos: oferecidos,
      adicionais_marcados: marcados.map(a => a.id), adicionais_centavos: adicionaisCentavos,
      mensalidade_original_centavos: original, cupom_pct: cupom, mensalidade_final_centavos: final,
      adesao_original_centavos: adesaoTabela, adesao_final_centavos: combinada ?? adesaoTabela,
    });
  }
  const escolhido = cotados.find(c => c.selecionado);

  return {
    status: "ok", regional, tabela: tabela.id, categoria,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos], participacao,
    cobra_rastreador: faixa.cobra_rastreador,
    adesao_final_centavos: escolhido ? escolhido.adesao_final_centavos : adesaoTabela,
    planos: cotados, valida_ate: somarDias(e.data, 7), // R25
  };
}
