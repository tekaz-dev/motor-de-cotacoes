# Testes realizados

## 1. Testes automáticos do motor (`npm test`)

São 26 testes com Vitest, que rodam o mesmo código de cálculo usado em produção.

**Os 10 casos de conferência do `dados.json`.** Cada um compara o resultado inteiro, ao centavo: status, regional, tabela, categoria, faixa, participação, adesão, planos (mensalidade original e final, adicionais, adesão original e final, quantidade de serviços) e validade.

**16 testes das regras**, para casos que os 10 não cobrem:

| Regra | O que foi testado |
|---|---|
| R7 | Normalização: `"VW - VolksWagen"` → `VWVOLKSWAGEN`, `"Toro Freedom 2.0 16V"` → `TOROFREEDOM2016V` |
| R17 | Meio centavo pra cima: 7% de R$ 25.801,50 = R$ 1.806,11; 10% em R$ 264,67 = R$ 238,20 |
| R1 | Estado em minúscula funciona; estado inexistente → `uf_sem_regional` |
| R2 | Sem estado e base com várias regionais → `uf_obrigatoria`; base com uma regional só → usa ela |
| R3 | Base inexistente → `base_inexistente`; base sem a regional → `regional_fora_da_base` |
| R4 | As duas pontas da vigência (29/09 na tabela antiga, 30/09 na nova); data sem tabela → `sem_tabela_vigente` |
| R5/R10 | Caminhão vai direto para a categoria e sai fora da tabela por `sem_faixa` |
| R8 | Família: T-Cross cai em caminhonete e Gol cai em carro |
| R9 | Ano abaixo do mínimo da marca → `ano_nao_coberto`, informando desde quando cobre |
| R11 | Um centavo acima do teto → `acima_do_teto` com o teto; exatamente no teto ainda cota |
| R13 | Plano que não apareceu → `plano_indisponivel` |
| R19 | Adicional inexistente é ignorado |
| R21 | Adicionais conflitantes → `adicionais_conflitantes` |
| R22 | Cupom fora de 5/10/15 → `entrada_invalida`; cupom aplicado sobre tabela + adicionais |
| R23 | Adesão combinada por plano (inclusive zero); a de tabela fica como original; valor negativo → erro |

## 2. Banco de dados (Postgres local e depois no Supabase)

- A migração roda duas vezes seguidas sem erro, ou seja, pode ser reaplicada.
- **Segurança por perfil (RLS):**
  - o vendedor lê a configuração mas não altera;
  - um vendedor não vê a negociação de outro;
  - o administrador vê tudo;
  - quem está sem login não lê nenhuma tabela.
- Ninguém vira administrador se cadastrando, porque o papel só pode ser definido pela chave de serviço.
- A cotação gerada não aceita alteração: um trigger bloqueia o UPDATE.
- A proposta pública devolve só a cotação daquele token.
- A carga do `dados.json` rodou duas vezes seguidas sem duplicar nada (5 regionais, 8 bases, 3 planos, 6 tabelas e 6 listas).
- As 12 tabelas estão com RLS ativo no Supabase.

## 3. Ponta a ponta no app publicado (15/12/2026)

Cada caso foi feito pela interface, como um vendedor faria: **nova negociação (cliente + veículo) → cotar → ajustar → gerar cotação → proposta**. O P01 usou a busca na API FIPE. Os outros foram digitados à mão.

| Caso | Situação | Esperado | No app | Cotação |
|---|---|---|---|---|
| P01 | Creta em SP | Essencial 275,05 · Principal 329,05 · part. 5.448,03 | igual | nº 000001 |
| P02 | Clio no PR, na borda de R$ 15.000 | Essencial 82,00 · Principal 121,92 · part. 1.500,00 | igual | nº 000002 |
| P03 | Compass na BA (importado) | só Principal 495,40 · part. 6.957,16 | igual | nº 000003 |
| P04 | Ranger no RS (caminhonete) | Principal 197,83 · part. 3.498,95 | igual | nº 000004 |
| P05 | CB 500F em PE (moto) | Motocicleta 165,00 · part. fixa 2.700,00 | igual | nº 000005 |
| P06 | BMW X2 em SP | fora da tabela: acima do teto (R$ 150.000) | igual | nº 000006 |
| P07 | Etios em GO + 2 adicionais | Essencial 260,94 · Principal 219,39 · part. 3.008,95 | igual | nº 000007 |
| P08 | CLA-200 em SP, data 25/09 | tabela antiga do Sudeste · Principal 482,40 · part. 6.465,27 | igual | nº 000008 |
| P09 | BYD Dolphin Mini em SC | fora da tabela: sem plano para o veículo | igual | nº 000009 |
| P10 | Polo no PA, cupom 10% | Essencial 238,20 · Principal 297,81 · part. 6.366,78 | igual | nº 000010 |

**Também foi verificado:**
- a proposta abre sem login (pedido sem cookies) e funciona no celular (375 px);
- `/negociacoes` e `/config` mandam para o login quem não entrou;
- a cotação gerada vai para o histórico, e a negociação vai para a etapa *Cotação*;
- `npm run build` sem erros de compilação nem de tipos.
