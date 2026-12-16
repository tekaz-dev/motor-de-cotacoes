# Farolux · Motor de cotações

Sistema de **proteção veicular** em que o vendedor cadastra o cliente e o veículo, cota os planos com as tabelas de preço reais e envia uma proposta com a marca **Farolux Proteção Veicular** (marca fictícia criada para o teste).

**App publicado:** https://motor-de-cotacoes.vercel.app · **Manual de como cotar:** [docs/MANUAL.md](docs/MANUAL.md) · **Testes realizados:** [docs/TESTES.md](docs/TESTES.md) · **API:** [docs/API.md](docs/API.md)

**Stack:** Next.js 15 (App Router) · TypeScript · Supabase (Postgres, Auth, RLS) · Tailwind CSS 4 · Vitest.

## O fluxo de quem vende

1. **Nova negociação**: cliente (nome, celular, e-mail) e veículo. Marca, modelo, ano e valor vêm da API FIPE, ou são digitados à mão se a API recusar.
2. **Cotar**: os planos aparecem lado a lado na hora, com mensalidade, adesão, participação e serviços.
3. **Ajustar**: o vendedor escolhe o plano, marca os adicionais, aplica o cupom (5/10/15%) e, se quiser, combina outra adesão. O valor é recalculado a cada mudança.
4. **Gerar cotação**: ela recebe um número e é gravada como retrato imutável, e a negociação passa para a etapa *Cotação*.
5. **Proposta**: o link público (`/p/<token>`) abre sem login e funciona no celular. Os botões são **Enviar no WhatsApp**, **Copiar link** e **Salvar em PDF**. Enviar pelo WhatsApp move a negociação para *Em negociação*.
6. **Funil**: tem as etapas Novo lead → Cotação → Em negociação → Venda / Perdida. Cada card tem botões para mover de etapa, e cada negociação guarda o seu histórico.

Um veículo **fora da tabela** (acima do teto, não coberto, ano não coberto ou sem faixa) também é gravado, sem planos e com o motivo.

## Arquitetura

| Parte | Onde |
|---|---|
| Motor de cálculo (regras R1–R26, puro e sem I/O) | `lib/engine/cotar.ts` |
| Testes: 10 casos de conferência + 16 testes das regras | `tests/casos.test.ts` |
| Schema, RLS, cotação imutável, proposta pública | `supabase/migrations/0001_schema.sql` |
| Carga do `dados.json` | `supabase/seed.sql` |
| Telas | `app/(app)/…` (logado), `app/p/[token]` (público), `app/login` |

- **Dinheiro é sempre inteiro, em centavos.** As divisões (participação percentual e cupom) arredondam meio centavo para cima, só com aritmética inteira.
- O motor recebe os dados no mesmo formato do `dados.json`. Nos testes ele lê o arquivo, e no app lê o banco. Por isso o que foi testado é o mesmo código que roda em produção.
- A cotação é **calculada no servidor** (server action) também na hora de gravar. O navegador nunca envia valores, só as escolhas do vendedor.

## Segurança

- Sem login não se acessa nada, a não ser a proposta pelo token aleatório, que vem da função `proposta_publica` e devolve só aquela cotação.
- **RLS em todas as tabelas**: o vendedor lê a configuração e vê só as próprias negociações e cotações. Só o administrador altera a configuração e vê tudo.
- O papel do usuário vem do `app_metadata`, que só a chave de serviço define. Ninguém vira admin se cadastrando.
- A cotação gerada não aceita UPDATE: um trigger impede a alteração.
- A chave de serviço fica só no servidor (Configuração › Usuários). Nenhum segredo no código: o `.env*` está fora do Git.

## Como rodar

```bash
npm install
cp .env.example .env.local   # preencha com Settings › API do seu projeto Supabase
npm test                     # motor: 26 testes, incluindo os 10 casos de conferência
npm run dev
```

**Banco (uma vez, no SQL Editor do Supabase):**
1. Rode `supabase/migrations/0001_schema.sql`.
2. Rode `supabase/seed.sql`. Ele baixa o `data/dados.json` deste repositório e carrega tudo.
3. Crie os usuários em *Authentication › Add user* (com *Auto Confirm*) e rode os dois `update` do fim do `seed.sql`. Se você tiver a chave de serviço no `.env.local`, `npm run seed` faz tudo isso de uma vez.

**Deploy (Vercel):** importe o repositório e configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. A última fica só no servidor, sem o prefixo `NEXT_PUBLIC_`.

## Perfis

| Perfil | Pode |
|---|---|
| Vendedor | Criar e cotar negociações, gerar e enviar propostas, mover no funil (só as suas) |
| Administrador | Tudo do vendedor, ver todas as negociações, editar a Configuração, criar usuários, cotar em outra data ou base |

Construído com o Claude (Anthropic): os commits têm o Claude como coautor.
