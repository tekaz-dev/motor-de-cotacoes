// Tipos espelham o formato do dados.json (dinheiro sempre em centavos, inteiro).

export type TipoVeiculo = "carro" | "moto" | "caminhao";

export interface Regional { id: string; nome: string; ufs: string[] }
export interface Base { id: string; nome: string; publico?: string; regionais: string[] }
export interface Categoria { id: string; nome: string; tipo_veiculo: string; desempate: number }
export interface Servico { id: string; nome: string; tipo: string; descricao?: string }
export interface Adicional { id: string; nome: string; preco_centavos: number; conflita_com: string[] }

export interface Composicao {
  servicos: { servico: string; detalhe?: string }[];
  adicionais: { adicional: string; preco_centavos: number }[];
}
export interface Plano {
  id: string; nome: string; descricao: string; tipo_veiculo: string; ordem: number;
  regionais: string[]; composicao: Record<string, Composicao>;
}

export type Participacao =
  | { tipo: "fixa"; centavos: number }
  | { tipo: "percentual"; bps: number };

export interface Faixa {
  categoria: string; fipe_de_centavos: number; fipe_ate_centavos: number;
  adesao_centavos: number | null; participacao: Participacao; cobra_rastreador: boolean;
  mensalidades: Record<string, number | null>;
}
export interface Tabela {
  id: string; regional: string; nome: string; vigente_de: string; vigente_ate: string | null;
  adesao_padrao_centavos: number; lista_de_veiculos: string;
  teto_centavos?: Record<string, number>; faixas: Faixa[];
}
export interface MarcaLista { marca: string; ano_minimo: number | null; familias: string[]; versoes: string[] }
export type ListaVeiculos = Record<string, MarcaLista[]>; // categoria -> marcas

export interface Dados {
  regionais: Regional[]; bases: Base[]; categorias: Categoria[]; servicos: Servico[];
  adicionais: Adicional[]; planos: Plano[]; tabelas: Tabela[];
}
export type GetLista = (id: string) => ListaVeiculos | null | Promise<ListaVeiculos | null>;

export interface Entrada {
  data: string; base: string; uf?: string | null; tipo: TipoVeiculo | string;
  marca: string; modelo: string; ano_modelo?: number | null; valor_fipe_centavos: number;
  plano?: string | null; adicionais?: Record<string, string[]>; adesoes?: Record<string, number>;
  cupom_pct?: number | null;
}

export type CodigoErro =
  | "uf_sem_regional" | "uf_obrigatoria" | "regional_fora_da_base" | "base_inexistente"
  | "sem_tabela_vigente" | "sem_plano_na_faixa" | "plano_indisponivel"
  | "adicionais_conflitantes" | "entrada_invalida";
export type MotivoFora = "nao_coberto" | "ano_nao_coberto" | "sem_faixa" | "acima_do_teto";

export interface ResultadoErro { status: "erro"; erro: CodigoErro; mensagem: string }
export interface ResultadoFora {
  status: "fora_da_tabela"; regional: string; tabela: string; categoria: string | null;
  motivo: MotivoFora; mensagem: string; teto_centavos: number | null; cobre_desde: number | null;
}
export interface PlanoCotado {
  plano: string; nome: string; descricao: string; selecionado: boolean;
  servicos: string[]; qtd_servicos: number;
  adicionais_oferecidos: { id: string; nome: string; preco_centavos: number; marcado: boolean; conflita_com: string[] }[];
  adicionais_marcados: string[]; adicionais_centavos: number;
  mensalidade_original_centavos: number; cupom_pct: number | null; mensalidade_final_centavos: number;
  adesao_original_centavos: number; adesao_final_centavos: number;
}
export interface ResultadoOk {
  status: "ok"; regional: string; tabela: string; categoria: string; faixa: [number, number];
  participacao: { tipo: "fixa" | "percentual"; bps: number | null; valor_centavos: number };
  cobra_rastreador: boolean; adesao_final_centavos: number; planos: PlanoCotado[]; valida_ate: string;
}
export type Resultado = ResultadoErro | ResultadoFora | ResultadoOk;
