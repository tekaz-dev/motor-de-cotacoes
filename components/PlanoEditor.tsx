"use client";
import { useState } from "react";
import { SaveForm } from "./SaveForm";
import { salvarPlano } from "@/app/(app)/config/actions";
import { brl, dinheiroInput, parseDinheiro } from "@/lib/format";
import type { Composicao } from "@/lib/engine/types";

type Item = { id: string; nome: string };
export function PlanoEditor({ plano, regionais, servicos, adicionais }: { plano?: any; regionais: Item[]; servicos: Item[]; adicionais: (Item & { preco_centavos: number })[] }) {
  const [comp, setComp] = useState<Record<string, Composicao>>(plano?.composicao ?? {});
  const [reg, setReg] = useState(regionais[0]?.id);
  const c: Composicao = comp[reg] ?? { servicos: [], adicionais: [] };
  const set = (n: Composicao) => setComp(x => ({ ...x, [reg]: n }));
  const nomeServ = Object.fromEntries(servicos.map(s => [s.id, s.nome]));
  const fora = servicos.filter(s => !c.servicos.some(x => x.servico === s.id));
  const mover = (i: number, d: number) => { const l = [...c.servicos]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set({ ...c, servicos: l }); };
  const copiarDe = (origem: string) => origem && comp[origem] && set(JSON.parse(JSON.stringify(comp[origem])));

  return (
    <SaveForm acao={salvarPlano} botao={plano ? "Salvar plano" : "Criar plano"}>
      <input type="hidden" name="id" value={plano?.id ?? ""} />
      <input type="hidden" name="composicao" value={JSON.stringify(comp)} />
      <div className="card p-5 grid gap-3 sm:grid-cols-2">
        <label><span className="rotulo">Nome</span><input name="nome" defaultValue={plano?.nome} className="campo" /></label>
        <label><span className="rotulo">Descrição</span><input name="descricao" defaultValue={plano?.descricao} className="campo" /></label>
        <label><span className="rotulo">Tipo de veículo</span><select name="tipo_veiculo" defaultValue={plano?.tipo_veiculo ?? "carro"} className="campo"><option value="carro">Carro</option><option value="moto">Moto</option><option value="caminhao">Caminhão</option></select></label>
        <label><span className="rotulo">Ordem de exibição</span><input name="ordem" type="number" defaultValue={plano?.ordem ?? 10} className="campo" /></label>
        <div className="sm:col-span-2"><p className="rotulo">Atende as regionais</p>
          <div className="flex flex-wrap gap-3">{regionais.map(r => <label key={r.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="regionais" value={r.id} defaultChecked={plano?.regionais.includes(r.id)} className="accent-tinta" />{r.nome}</label>)}</div></div>
      </div>

      <div className="card mt-4">
        <div className="flex gap-1 overflow-x-auto border-b border-linha px-3 pt-3">
          {regionais.map(r => <button type="button" key={r.id} onClick={() => setReg(r.id)} className={`shrink-0 px-3 py-2 text-sm font-semibold rounded-t-lg cursor-pointer ${reg === r.id ? "bg-papel text-tinta" : "text-tinta/50"}`}>{r.nome}</button>)}
        </div>
        <div className="p-5 grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="font-bold">Serviços nesta regional ({c.servicos.length})</p>
              <select aria-label="Copiar composição de outra regional" className="campo-sm w-auto" value="" onChange={e => copiarDe(e.target.value)}>
                <option value="">Copiar de outra regional…</option>{regionais.filter(r => r.id !== reg && comp[r.id]).map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}
              </select>
            </div>
            <ul className="space-y-1.5">
              {c.servicos.map((s, i) => (
                <li key={s.servico} className="flex items-center gap-2 rounded-lg border border-linha p-2">
                  <div className="flex flex-col"><button type="button" onClick={() => mover(i, -1)} className="text-xs px-1 hover:bg-tinta/5 rounded cursor-pointer" aria-label="Subir">▲</button><button type="button" onClick={() => mover(i, 1)} className="text-xs px-1 hover:bg-tinta/5 rounded cursor-pointer" aria-label="Descer">▼</button></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{nomeServ[s.servico] ?? s.servico}</p>
                    <input aria-label="Detalhe" placeholder="Detalhe (opcional), ex.: 500km de ida e 500km de volta" className="campo-sm h-8 mt-1" value={s.detalhe ?? ""} onChange={e => set({ ...c, servicos: c.servicos.map((x, j) => j === i ? { servico: x.servico, ...(e.target.value ? { detalhe: e.target.value } : {}) } : x) })} />
                  </div>
                  <button type="button" onClick={() => set({ ...c, servicos: c.servicos.filter((_, j) => j !== i) })} className="btn-ghost btn-sm text-alerta">Tirar</button>
                </li>
              ))}
            </ul>
            {fora.length > 0 && <select aria-label="Incluir serviço" className="campo-sm mt-2" value="" onChange={e => e.target.value && set({ ...c, servicos: [...c.servicos, { servico: e.target.value }] })}>
              <option value="">+ Incluir serviço…</option>{fora.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>}
          </div>
          <div>
            <p className="font-bold mb-2">Adicionais oferecidos</p>
            <ul className="space-y-2">
              {adicionais.map(a => {
                const atual = c.adicionais.find(x => x.adicional === a.id);
                return (
                  <li key={a.id} className="flex items-center gap-2">
                    <input type="checkbox" className="accent-tinta h-4 w-4" checked={!!atual} aria-label={a.nome}
                      onChange={() => set({ ...c, adicionais: atual ? c.adicionais.filter(x => x.adicional !== a.id) : [...c.adicionais, { adicional: a.id, preco_centavos: a.preco_centavos }] })} />
                    <span className="flex-1 text-sm">{a.nome}</span>
                    {atual ? <input aria-label={`Preço de ${a.nome}`} className="campo-sm w-24 num" defaultValue={dinheiroInput(atual.preco_centavos)} key={reg + a.id}
                      onBlur={e => { const v = parseDinheiro(e.target.value); if (v != null) set({ ...c, adicionais: c.adicionais.map(x => x.adicional === a.id ? { ...x, preco_centavos: v } : x) }); }} />
                      : <span className="text-xs text-tinta/40 w-24 text-right">{brl(a.preco_centavos)}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      <p className="text-xs text-tinta/50 mt-3">As mudanças das abas só são gravadas ao clicar em “Salvar plano”.</p>
    </SaveForm>
  );
}
