import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cotar, divArred, normalizar } from "../lib/engine/cotar";
import type { Dados, Entrada } from "../lib/engine/types";

const dados = JSON.parse(readFileSync(new URL("../data/dados.json", import.meta.url), "utf8"));
const getLista = (id: string) => dados.listas_de_veiculos[id] ?? null;
const run = (e: Partial<Entrada>) => cotar({ ...base, ...e } as Entrada, dados as Dados, getLista);
const base: Entrada = {
  data: "2026-12-14", base: "ligados-internos", uf: "SP", tipo: "carro", marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.", ano_modelo: 2018, valor_fipe_centavos: 7782900,
};

describe("casos de conferência", () => {
  for (const caso of dados.casos_de_conferencia.casos) {
    it(`${caso.id} — ${caso.titulo}`, async () => {
      expect(await run(caso.entrada)).toMatchObject(caso.esperado);
    });
  }
});

describe("regras", () => {
  it("R7 normaliza", () => {
    expect(normalizar("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    expect(normalizar("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
  });
  it("R17 meio centavo pra cima", () => {
    expect(divArred(2580150 * 700, 10000)).toBe(180611);
    expect(divArred(26467 * 90, 100)).toBe(23820);
  });
  it("R1 uf minúscula e uf sem regional", async () => {
    expect((await run({ uf: "sp" })).status).toBe("ok");
    expect(await run({ uf: "XX" })).toMatchObject({ status: "erro", erro: "uf_sem_regional" });
  });
  it("R2 sem uf com base de várias regionais", async () => {
    expect(await run({ uf: "" })).toMatchObject({ erro: "uf_obrigatoria" });
  });
  it("R2 sem uf com base de uma regional", async () => {
    const d = { ...dados, bases: [{ id: "b1", nome: "B", regionais: ["sul"] }] };
    const r = await cotar({ ...base, base: "b1", uf: null, marca: "Renault", modelo: "Clio Authentique Hi-Flex 1.0 16V 5p", valor_fipe_centavos: 1500000 }, d, getLista);
    expect(r).toMatchObject({ status: "ok", regional: "sul" });
  });
  it("R3 base inexistente e regional fora da base", async () => {
    expect(await run({ base: "nada" })).toMatchObject({ erro: "base_inexistente" });
    const d = { ...dados, bases: [{ id: "b1", nome: "B", regionais: ["sul"] }] };
    expect(await cotar({ ...base, base: "b1" }, d, getLista)).toMatchObject({ erro: "regional_fora_da_base" });
  });
  it("R4 ponta da vigência e sem tabela", async () => {
    expect(await run({ data: "2026-09-29" })).toMatchObject({ tabela: "sudeste-2026-09-18" });
    expect(await run({ data: "2026-09-30" })).toMatchObject({ tabela: "sudeste-2026-09-30" });
    expect(await run({ data: "2026-01-01" })).toMatchObject({ erro: "sem_tabela_vigente" });
  });
  it("R5/R10 caminhão sai sem faixa", async () => {
    expect(await run({ tipo: "caminhao", marca: "Volvo", modelo: "FH" })).toMatchObject({ status: "fora_da_tabela", categoria: "caminhao", motivo: "sem_faixa" });
  });
  it("R8 família: T-Cross em caminhonete, Gol em carro", async () => {
    expect(await run({ marca: "VW - VolksWagen", modelo: "T-Cross Sense 200 TSI 1.0 Flex Aut.", valor_fipe_centavos: 9000000 })).toMatchObject({ categoria: "caminhonete_especial" });
    expect(await run({ marca: "VW - VolksWagen", modelo: "Gol City (Trend) 1.0 Mi Total Flex 8V 4p", valor_fipe_centavos: 2000000 })).toMatchObject({ categoria: "carro" });
  });
  it("R9 ano não coberto informa desde quando", async () => {
    const r = await run({ marca: "Ford", modelo: "Ka 1.0", ano_modelo: 1990, valor_fipe_centavos: 500000 });
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto", cobre_desde: 1993 });
  });
  it("R11 acima do teto informa o teto; teto exato ainda cota", async () => {
    expect(await run({ valor_fipe_centavos: 15000001 })).toMatchObject({ motivo: "acima_do_teto", teto_centavos: 15000000 });
    expect((await run({ valor_fipe_centavos: 15000000 })).status).toBe("ok");
  });
  it("R13 plano indisponível", async () => {
    expect(await run({ plano: "motocicleta" })).toMatchObject({ erro: "plano_indisponivel" });
  });
  it("R19 adicional inexistente é ignorado", async () => {
    const r: any = await run({ adicionais: { essencial: ["nao_existe"] } });
    expect(r.planos[0].adicionais_marcados).toEqual([]);
  });
  it("R21 adicionais conflitantes", async () => {
    const d = { ...dados, adicionais: dados.adicionais.map((a: any) => a.id === "vidros_75" ? { ...a, conflita_com: ["terceiros_mais_20_mil"] } : a) };
    const r = await cotar({ ...base, adicionais: { essencial: ["vidros_75", "terceiros_mais_20_mil"] } }, d, getLista);
    expect(r).toMatchObject({ erro: "adicionais_conflitantes" });
  });
  it("R22 cupom inválido e cupom com adicionais", async () => {
    expect(await run({ cupom_pct: 7 })).toMatchObject({ erro: "entrada_invalida" });
    const r: any = await run({ cupom_pct: 10, adicionais: { essencial: ["vidros_75"] } });
    expect(r.planos[0].mensalidade_final_centavos).toBe(divArred((27505 + 6000) * 90, 100));
    expect(r.planos[0].mensalidade_original_centavos).toBe(27505);
  });
  it("R23 adesão combinada por plano", async () => {
    const r: any = await run({ plano: "principal", adesoes: { principal: 0 } });
    expect(r.adesao_final_centavos).toBe(0);
    expect(r.planos[1]).toMatchObject({ adesao_original_centavos: 24999, adesao_final_centavos: 0 });
    expect(r.planos[0].adesao_final_centavos).toBe(24999);
    expect(await run({ adesoes: { principal: -1 } })).toMatchObject({ erro: "entrada_invalida" });
  });
});
