"use client";
import { useState } from "react";
import { SaveForm } from "./SaveForm";
import { salvarTabela } from "@/app/(app)/config/actions";
import { brl, dinheiroInput, parseDinheiro } from "@/lib/format";
import type { Faixa } from "@/lib/engine/types";

type Item = { id: string; nome: string };
export function TabelaEditor({ tabela, categorias, planos, listas }: { tabela: any; categorias: Item[]; planos: (Item & { tipo_veiculo: string })[]; listas: string[] }) {
  const [faixas, setFaixas] = useState<Faixa[]>(tabela.faixas);
  const [cat, setCat] = useState(categorias.find(c => tabela.faixas.some((f: Faixa) => f.categoria === c.id))?.id ?? categorias[0]?.id);
  const daCat = faixas.map((f, i) => ({ f, i })).filter(x => x.f.categoria === cat).sort((a, b) => a.f.fipe_de_centavos - b.f.fipe_de_centavos);
  const teto = daCat.length ? Math.max(...daCat.map(x => x.f.fipe_ate_centavos)) : null;
  const planosCat = planos.filter(p => p.tipo_veiculo === (cat === "moto" ? "moto" : cat === "caminhao" ? "caminhao" : "carro"));
  const upd = (i: number, patch: Partial<Faixa>) => setFaixas(l => l.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const nova = () => {
    const ult = daCat.at(-1)?.f;
    const de = ult ? ult.fipe_ate_centavos + 1 : 0;
    setFaixas(l => [...l, { categoria: cat, fipe_de_centavos: de, fipe_ate_centavos: de + 999999, adesao_centavos: null, participacao: ult?.participacao ?? { tipo: "percentual", bps: 700 }, cobra_rastreador: false, mensalidades: Object.fromEntries(planosCat.map(p => [p.id, ult?.mensalidades[p.id] ?? null])) }]);
  };
  const D = ({ v, on, label }: { v: number | null; on: (c: number | null) => void; label: string }) =>
    <input aria-label={label} className="campo-sm h-8 w-28 num" defaultValue={dinheiroInput(v)} onBlur={e => on(parseDinheiro(e.target.value))} />;

  return (
    <SaveForm acao={salvarTabela} botao="Salvar tabela">
      <input type="hidden" name="id" value={tabela.id} />
      <input type="hidden" name="regional" value={tabela.regional} />
      <input type="hidden" name="faixas" value={JSON.stringify(faixas)} />
      <div className="card p-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="lg:col-span-2"><span className="rotulo">Nome</span><input name="nome" defaultValue={tabela.nome} className="campo" /></label>
        <label><span className="rotulo">Vigente de</span><input type="date" name="vigente_de" defaultValue={tabela.vigente_de} className="campo" /></label>
        <label><span className="rotulo">Vigente até <span className="font-normal text-tinta/45">(vazio = sem fim)</span></span><input type="date" name="vigente_ate" defaultValue={tabela.vigente_ate ?? ""} className="campo" /></label>
        <label><span className="rotulo">Adesão padrão (R$)</span><input name="adesao_padrao" defaultValue={dinheiroInput(tabela.adesao_padrao_centavos)} className="campo num" /></label>
        <label className="lg:col-span-2"><span className="rotulo">Lista de veículos</span><select name="lista_de_veiculos" defaultValue={tabela.lista_de_veiculos} className="campo">{listas.map(l => <option key={l}>{l}</option>)}</select></label>
      </div>

      <div className="card mt-4">
        <div className="flex gap-1 overflow-x-auto border-b border-linha px-3 pt-3">
          {categorias.map(c => <button type="button" key={c.id} onClick={() => setCat(c.id)} className={`shrink-0 px-3 py-2 text-sm font-semibold rounded-t-lg cursor-pointer ${cat === c.id ? "bg-papel" : "text-tinta/50"}`}>{c.nome} <span className="text-tinta/40">{faixas.filter(f => f.categoria === c.id).length}</span></button>)}
        </div>
        <div className="p-4 overflow-x-auto">
          <p className="text-xs text-tinta/55 mb-2">{teto ? <>Teto da categoria (maior “até”): <b>{brl(teto)}</b>. Acima dele não cota.</> : "Sem faixas: veículos desta categoria saem como fora da tabela."} Mensalidade vazia = plano não oferecido na faixa. Adesão vazia = adesão padrão.</p>
          <table className="tabela-lista min-w-[880px]" key={cat}>
            <thead><tr><th>FIPE de</th><th>FIPE até</th><th>Adesão</th><th>Participação</th><th>Rastreador</th>{planosCat.map(p => <th key={p.id}>{p.nome}</th>)}<th></th></tr></thead>
            <tbody>
              {daCat.map(({ f, i }) => (
                <tr key={i}>
                  <td><D label="FIPE de" v={f.fipe_de_centavos} on={v => upd(i, { fipe_de_centavos: v ?? 0 })} /></td>
                  <td><D label="FIPE até" v={f.fipe_ate_centavos} on={v => upd(i, { fipe_ate_centavos: v ?? 0 })} /></td>
                  <td><D label="Adesão" v={f.adesao_centavos} on={v => upd(i, { adesao_centavos: v })} /></td>
                  <td className="whitespace-nowrap">
                    <select aria-label="Tipo de participação" className="campo-sm h-8 w-24 mr-1" value={f.participacao.tipo} onChange={e => upd(i, { participacao: e.target.value === "fixa" ? { tipo: "fixa", centavos: 0 } : { tipo: "percentual", bps: 700 } })}><option value="fixa">Fixa R$</option><option value="percentual">% FIPE</option></select>
                    {f.participacao.tipo === "fixa"
                      ? <D label="Participação fixa" v={f.participacao.centavos} on={v => upd(i, { participacao: { tipo: "fixa", centavos: v ?? 0 } })} />
                      : <input aria-label="Percentual" className="campo-sm h-8 w-20 num" defaultValue={String(f.participacao.bps / 100).replace(".", ",")} onBlur={e => upd(i, { participacao: { tipo: "percentual", bps: Math.round(Number(e.target.value.replace(",", ".")) * 100) || 0 } })} />}
                  </td>
                  <td className="text-center"><input type="checkbox" aria-label="Cobra rastreador" className="accent-tinta h-4 w-4" checked={f.cobra_rastreador} onChange={e => upd(i, { cobra_rastreador: e.target.checked })} /></td>
                  {planosCat.map(p => <td key={p.id}><D label={`Mensalidade ${p.nome}`} v={f.mensalidades[p.id] ?? null} on={v => upd(i, { mensalidades: { ...f.mensalidades, [p.id]: v } })} /></td>)}
                  <td><button type="button" onClick={() => setFaixas(l => l.filter((_, j) => j !== i))} className="btn-ghost btn-sm text-alerta">Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" onClick={nova} className="btn-sec btn-sm mt-3">+ Nova faixa</button>
        </div>
      </div>
      <p className="text-xs text-tinta/50 mt-3">Cotações já geradas não mudam ao salvar: elas são um retrato. Para uma tabela nova com outra vigência, use “Criar nova vigência” na lista.</p>
    </SaveForm>
  );
}
