# Manual: como cotar na Farolux

**App:** https://motor-de-cotacoes.vercel.app

Cotar uma proteção leva 6 passos e uns 2 minutos: **cliente → veículo → planos → cotação → proposta → funil**.

---

## 1. Entrar

Use o e-mail e a senha que você recebeu. **Vendedor** cota e acompanha as próprias negociações. **Administrador** faz o mesmo, vê todas as negociações e edita as tabelas em *Configuração*.

<img src="img/01-login.png" width="320" alt="Tela de login">

## 2. Início: o resumo do dia

Mostra as negociações abertas, as cotações e propostas enviadas hoje, as vendas, o funil e as negociações paradas há mais tempo. O botão **+ Nova negociação** começa uma venda.

![Início](img/02-inicio.png)

## 3. Nova negociação: cliente e veículo

1. **Cliente:** nome e celular com DDD (é o WhatsApp para onde vai a proposta). O e-mail é opcional.
2. **Veículo:** escolha o tipo (carro, moto ou caminhão). Em **Buscar na tabela FIPE**, escolha marca → modelo → ano. A **marca, o modelo, o ano e o valor FIPE são preenchidos sozinhos**.
   - Se a FIPE recusar (ela tem limite de pedidos), digite os quatro campos à mão. O modelo deve ser escrito como a FIPE escreve.
3. **Estado onde o veículo circula:** é ele que define a regional e a tabela de preço.
4. Clique em **Salvar e cotar →**.

![Nova negociação](img/03-nova-negociacao.png)

## 4. Cotar: os planos lado a lado

Assim que a negociação é salva, os planos disponíveis aparecem com o preço da tabela vigente. Cada plano mostra a **mensalidade**, a **adesão** e os **serviços**. No topo ficam a categoria, a **participação** (o valor pago em caso de evento) e a faixa FIPE.

- **Adicionais:** ao marcar um, o preço dele soma na mensalidade daquele plano.
- **Cupom** (5, 10 ou 15%), na barra de baixo: dá desconto só na mensalidade.
- **Adesão combinada:** se você negociou outra adesão com o cliente, digite o valor no campo do plano.
- Clique em **Escolher este plano** no plano que o cliente quer e depois em **Gerar cotação**.

O administrador também pode mudar a **data da cotação** e a **base**. Isso serve, por exemplo, para conferir a tabela antiga do Sudeste com a data 25/09/2026.

![Cotar](img/04-cotar.png)

> **Fora da tabela:** um veículo acima do teto, fora da lista de veículos ou com ano não coberto aparece com o motivo, sem planos. O botão **Gravar cotação fora da tabela** registra a tentativa mesmo assim.

## 5. Cotação gerada e envio da proposta

A cotação recebe um **número** e vira um **retrato**: ela não muda mais, mesmo que a tabela mude depois. A proposta vale **7 dias**. Logo abaixo aparecem três botões:

- **Enviar no WhatsApp:** abre o WhatsApp com a mensagem e o link da proposta prontos. A negociação vai sozinha para **Em negociação**.
- **Copiar link** e **Abrir proposta**.

![Cotação gerada](img/05-cotacao-gerada.png)

## 6. A proposta que o cliente recebe

É um link público, que abre **sem login** e **no celular**. Mostra o cliente, o veículo, o valor FIPE, a adesão, a participação, o plano escolhido com todos os serviços, a validade e o contato do vendedor. Os botões **Falar no WhatsApp** e **Salvar em PDF** ficam no fim da página.

<img src="img/06-proposta-celular.png" width="300" alt="Proposta no celular">

## 7. Funil

Cada card é uma negociação. Use **←** e **Etapa →** para mover entre **Novo lead → Cotação → Em negociação → Venda**, ou marque **Perdida**. Dentro da negociação também dá para mudar a etapa e informar o motivo da perda. O **Histórico** registra tudo: quando foi criada, cotada, enviada e movida.

![Funil](img/07-funil.png)

## 8. Cotações

O histórico de todas as cotações, com o número, o cliente, o plano, a mensalidade, a validade e o botão para abrir a proposta. Dá para buscar pelo número.

![Cotações](img/08-cotacoes.png)

## 9. Configuração (só administrador)

- **Regionais:** os estados de cada uma. Cada estado fica em uma só.
- **Bases:** as regionais que cada base atende.
- **Serviços** e **Adicionais:** nome, preço e conflitos entre adicionais.
- **Planos:** o que cada plano inclui **em cada regional**, com o detalhe de cada serviço e os adicionais oferecidos.
- **Tabelas de preços:** vigência, adesão padrão e cada faixa (valores FIPE, participação, rastreador e mensalidade por plano). O botão **Criar nova vigência** copia uma tabela para começar uma vigência nova.
- **Usuários:** criar acessos, escolher o perfil, a base e o WhatsApp que aparece na proposta, e bloquear quem não deve mais entrar.

![Configuração de tabela](img/09-config-tabela.png)
