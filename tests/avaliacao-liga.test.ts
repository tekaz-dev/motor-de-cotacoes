// Cenários que a banca da Liga testou no site em 18/12/2026 (negociações "Avaliação Liga ...").
// Cada teste repete a entrada que eles digitaram e confere o que o motor tem que responder.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cotar, divArred } from "../lib/engine/cotar";
import type { Dados, Entrada } from "../lib/engine/types";

const dados = JSON.parse(readFileSync(new URL("../data/dados.json", import.meta.url), "utf8"));
const getLista = (id: string) => dados.listas_de_veiculos[id] ?? null;
const creta: Entrada = {
  data: "2026-12-18", base: "ligados-internos", uf: "SP", tipo: "carro", marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.", ano_modelo: 2018, valor_fipe_centavos: 7782900,
};
const run = (e: Partial<Entrada>) => cotar({ ...creta, ...e } as Entrada, dados as Dados, getLista);
const plano = (r: any, id: string) => r.planos.find((p: any) => p.plano === id);

describe("cenários da banca (18/12)", () => {
  it("cotação nº 000018: Principal + 2 adicionais (R$ 50) + adesão R$ 100 + cupom 10% = R$ 341,15", async () => {
    const r: any = await run({
      plano: "principal",
      adicionais: { principal: ["carro_reserva_mais_15_dias", "uso_em_aplicativo"] },
      adesoes: { principal: 10000 }, cupom_pct: 10,
    });
    expect(r.status).toBe("ok");
    const p = plano(r, "principal");
    expect(p.adicionais_centavos).toBe(5000);
    expect(p.mensalidade_final_centavos).toBe(34115); // (329,05 + 50,00) × 0,90 = 341,145 → 341,15
    expect(p.adesao_final_centavos).toBe(10000);
  });

  it("S02: FIPE com centavos (R$ 77.829,50) no RJ — mesma regional Sudeste, participação arredonda meio centavo pra cima", async () => {
    const r: any = await run({ uf: "RJ", valor_fipe_centavos: 7782950 });
    expect(r).toMatchObject({ status: "ok", regional: "sudeste", categoria: "carro" });
    expect(r.participacao.valor_centavos).toBe(divArred(7782950 * 700, 10000));
    expect(r.participacao.valor_centavos).toBe(544807); // 5.448,065 → 5.448,07
    expect(plano(r, "principal").mensalidade_final_centavos).toBe(32905);
  });

  it("S03: Nissan March 1994 fica fora da tabela e diz desde quando cobre", async () => {
    const r: any = await run({ marca: "Nissan", modelo: "March 1.0 16V Flex 5p", ano_modelo: 1994, valor_fipe_centavos: 900000 });
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto", cobre_desde: 1995 });
  });

  it("S05: Citroën Jumper Furgão (van) em MG cai em categoria sem faixa", async () => {
    const r: any = await run({ uf: "MG", marca: "Citroën", modelo: "Jumper Furgão 2.2 HDI Diesel", ano_modelo: 2020, valor_fipe_centavos: 12000000 });
    expect(r).toMatchObject({ status: "fora_da_tabela", categoria: "van", motivo: "sem_faixa" });
  });

  it("S06/S07: Audi A3 é importado e só tem o Principal", async () => {
    const r: any = await run({ marca: "Audi", modelo: "A3 Sedan 2.0 TFSI S-tronic", ano_modelo: 2019, valor_fipe_centavos: 14200000 });
    expect(r).toMatchObject({ status: "ok", categoria: "importado" });
    expect(r.planos.map((p: any) => p.plano)).toEqual(["principal"]);
  });

  it("P06 na data da banca: BMW X2 acima do teto continua fora (não cota pelo teto)", async () => {
    const r: any = await run({ marca: "BMW", modelo: "X2 SDRIVE 20i 2.0/2.0 TB A. Flex 16V Aut", ano_modelo: 2021, valor_fipe_centavos: 16736800 });
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "acima_do_teto" });
  });
});

describe("bordas extras", () => {
  it("todas as 8 bases cotam o mesmo Creta em SP", async () => {
    for (const b of dados.bases) {
      const r: any = await run({ base: b.id });
      if (b.regionais.includes("sudeste")) expect(r.status).toBe("ok");
      else expect(r).toMatchObject({ status: "erro", erro: "regional_fora_da_base" });
    }
  });
  it("FIPE negativa ou quebrada é entrada inválida", async () => {
    for (const v of [-1, 1.5, NaN]) expect(await run({ valor_fipe_centavos: v })).toMatchObject({ status: "erro" });
  });
  it("cupom fora da lista (7%) é recusado", async () => {
    expect(await run({ plano: "principal", cupom_pct: 7 })).toMatchObject({ status: "erro", erro: "entrada_invalida" });
  });
  it("UF com espaço e minúscula funciona", async () => {
    expect((await run({ uf: " rj " })).status).toBe("ok");
  });
  it("adicional de outro plano não entra no preço", async () => {
    const r: any = await run({ adicionais: { essencial: ["vidros_75"] } });
    expect(plano(r, "principal").adicionais_centavos).toBe(0);
  });
  it("mesma entrada → mesmo resultado (motor puro)", async () => {
    expect(JSON.stringify(await run({}))).toBe(JSON.stringify(await run({})));
  });
});
