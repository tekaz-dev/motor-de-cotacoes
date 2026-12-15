-- Carrega o dados.json direto do repositório público, sem precisar de chave nenhuma.
-- Rode no SQL Editor do Supabase depois da migração. Pode rodar de novo: faz upsert.
create extension if not exists http with schema extensions;

create or replace function public.importar_dados(d jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare k text; v jsonb;
begin
  insert into regionais select * from jsonb_populate_recordset(null::regionais, d->'regionais')
    on conflict (id) do update set nome = excluded.nome, ufs = excluded.ufs;
  insert into bases select * from jsonb_populate_recordset(null::bases, d->'bases')
    on conflict (id) do update set nome = excluded.nome, publico = excluded.publico, regionais = excluded.regionais;
  insert into categorias select * from jsonb_populate_recordset(null::categorias, d->'categorias')
    on conflict (id) do update set nome = excluded.nome, tipo_veiculo = excluded.tipo_veiculo, desempate = excluded.desempate;
  insert into servicos select * from jsonb_populate_recordset(null::servicos, d->'servicos')
    on conflict (id) do update set nome = excluded.nome, tipo = excluded.tipo, descricao = excluded.descricao;
  insert into adicionais select * from jsonb_populate_recordset(null::adicionais, d->'adicionais')
    on conflict (id) do update set nome = excluded.nome, preco_centavos = excluded.preco_centavos, conflita_com = excluded.conflita_com;
  insert into planos select * from jsonb_populate_recordset(null::planos, d->'planos')
    on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao, tipo_veiculo = excluded.tipo_veiculo,
      ordem = excluded.ordem, regionais = excluded.regionais, composicao = excluded.composicao;
  insert into tabelas select * from jsonb_populate_recordset(null::tabelas, d->'tabelas')
    on conflict (id) do update set regional = excluded.regional, nome = excluded.nome, vigente_de = excluded.vigente_de,
      vigente_ate = excluded.vigente_ate, adesao_padrao_centavos = excluded.adesao_padrao_centavos,
      lista_de_veiculos = excluded.lista_de_veiculos, faixas = excluded.faixas;
  for k, v in select * from jsonb_each(d->'listas_de_veiculos') loop
    insert into listas_veiculos (id, conteudo) values (k, v) on conflict (id) do update set conteudo = excluded.conteudo;
  end loop;
  return format('%s regionais, %s bases, %s planos, %s tabelas, %s listas',
    jsonb_array_length(d->'regionais'), jsonb_array_length(d->'bases'), jsonb_array_length(d->'planos'),
    jsonb_array_length(d->'tabelas'), (select count(*) from jsonb_object_keys(d->'listas_de_veiculos')));
end $$;
revoke all on function public.importar_dados(jsonb) from public, anon, authenticated;

select public.importar_dados(content::jsonb)
from extensions.http_get('https://raw.githubusercontent.com/tekaz-dev/motor-de-cotacoes/main/data/dados.json');

-- Usuários de teste: crie em Authentication › Users › Add user (marque "Auto Confirm User") e depois rode:
-- update public.profiles set papel = 'admin', nome = 'Ana Administradora', base_id = 'ligados-internos', whatsapp = '11999990001' where email = 'admin@faro-cotador.test';
-- update public.profiles set papel = 'vendedor', nome = 'Victor Vendedor', base_id = 'ligados-internos', whatsapp = '11999990002' where email = 'vendedor@faro-cotador.test';
