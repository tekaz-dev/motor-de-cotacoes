# API do motor de cotações

A API roda o mesmo motor do app, com as tabelas que estão no banco, e **não grava nada**. Ela serve para conferir casos novos sem passar pelas telas.

Base: `https://motor-de-cotacoes.vercel.app`

## 1. Pegar um token (vale 1 hora)

`POST /api/token`

```json
{ "email": "vendedor@faro-cotador.test", "senha": "SUA_SENHA" }
```
Resposta: `{ "access_token": "eyJ...", "token_type": "Bearer", "expira_em_segundos": 3600 }`

## 2. Cotar

`POST /api/cotar` com o header `Authorization: Bearer <access_token>`

O corpo é **uma entrada** no mesmo formato de `casos_de_conferencia[].entrada` do `dados.json`. Também é aceito o caso inteiro (`{ "entrada": {...} }`) ou **uma lista** com até 100 entradas.

```json
{
  "data": "2026-12-14", "base": "ligados-internos", "uf": "SP", "tipo": "carro",
  "marca": "Hyundai", "modelo": "Creta Attitude 1.6 16V Flex Aut.", "ano_modelo": 2018,
  "valor_fipe_centavos": 7782900, "plano": "principal"
}
```

A resposta usa o mesmo formato do `esperado`, com `status` `ok`, `fora_da_tabela` ou `erro`. Ela traz alguns campos a mais: nomes, serviços como texto e adicionais oferecidos.

Sem token, a API responde `401`. Com JSON inválido, responde `400`.

## Exemplos no Windows (PowerShell)

```powershell
$base  = "https://motor-de-cotacoes.vercel.app"
$login = @{ email = "vendedor@faro-cotador.test"; senha = "SUA_SENHA" } | ConvertTo-Json
$token = (Invoke-RestMethod -Method Post -Uri "$base/api/token" -ContentType "application/json" -Body $login).access_token
$h     = @{ Authorization = "Bearer $token" }

# um caso
$caso = @{ data="2026-12-14"; base="ligados-internos"; uf="SP"; tipo="carro"; marca="Hyundai";
           modelo="Creta Attitude 1.6 16V Flex Aut."; ano_modelo=2018; valor_fipe_centavos=7782900; plano="principal" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/cotar" -Headers $h -ContentType "application/json" -Body $caso | ConvertTo-Json -Depth 6

# os 10 casos do dados.json, comparando com o esperado
$d = Get-Content .\data\dados.json -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($c in $d.casos_de_conferencia.casos) {
  $r = Invoke-RestMethod -Method Post -Uri "$base/api/cotar" -Headers $h -ContentType "application/json; charset=utf-8" `
       -Body ([Text.Encoding]::UTF8.GetBytes(($c.entrada | ConvertTo-Json -Depth 5)))
  $ok = ($r.status -eq $c.esperado.status) -and (($r.planos.mensalidade_final_centavos -join ",") -eq ($c.esperado.planos.mensalidade_final_centavos -join ","))
  "{0}  {1}  {2}" -f $c.id, $r.status, $(if ($ok) { "OK" } else { "DIFERENTE" })
}
```

## Exemplo com curl (Linux, Mac ou Git Bash)

```bash
BASE=https://motor-de-cotacoes.vercel.app
TOKEN=$(curl -s -X POST $BASE/api/token -H 'Content-Type: application/json' \
  -d '{"email":"vendedor@faro-cotador.test","senha":"SUA_SENHA"}' | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
curl -s -X POST $BASE/api/cotar -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"data":"2026-12-14","base":"ligados-internos","uf":"SP","tipo":"carro","marca":"Hyundai","modelo":"Creta Attitude 1.6 16V Flex Aut.","ano_modelo":2018,"valor_fipe_centavos":7782900,"plano":"principal"}'
```
