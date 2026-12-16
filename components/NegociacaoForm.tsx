"use client";
import { startTransition, useActionState, useEffect, useMemo, useState } from "react";
import type { EstadoForm } from "@/app/(app)/negociacoes/actions";
import { celularBR, dinheiroInput, NOME_UF, UFS } from "@/lib/format";

type Opcao = { code: string; name: string };
const API = "https://fipe.parallelum.com.br/api/v2";
const TIPO_API: Record<string, string> = { carro: "cars", moto: "motorcycles", caminhao: "trucks" };

async function fipe<T>(path: string): Promise<T> {
  const r = await fetch(API + path);
  if (r.status === 429) throw new Error("A tabela FIPE recusou por excesso de pedidos. Digite os dados à mão ou tente em 1 minuto.");
  if (!r.ok) throw new Error("Não foi possível consultar a FIPE agora. Digite os dados à mão.");
  return r.json();
}

export type ValoresNeg = Partial<{ cliente_nome: string; cliente_celular: string; cliente_email: string | null; placa: string | null; tipo: string; marca: string; modelo: string; ano_modelo: number | null; valor_fipe_centavos: number; uf: string | null }>;

export function NegociacaoForm({ acao, inicial = {}, bases, baseAtual, textoBotao }: {
  acao: (s: EstadoForm, fd: FormData) => Promise<EstadoForm>; inicial?: ValoresNeg;
  bases?: { id: string; nome: string }[]; baseAtual?: string | null; textoBotao: string;
}) {
  const [estado, enviar, pendente] = useActionState(acao, null);
  const e = estado?.erros ?? {};
  const [tipo, setTipo] = useState(inicial.tipo ?? "carro");
  const [marca, setMarca] = useState(inicial.marca ?? "");
  const [modelo, setModelo] = useState(inicial.modelo ?? "");
  const [ano, setAno] = useState(inicial.ano_modelo ? String(inicial.ano_modelo) : "");
  const [valor, setValor] = useState(dinheiroInput(inicial.valor_fipe_centavos));
  const [celular, setCelular] = useState(inicial.cliente_celular ? celularBR(inicial.cliente_celular) : "");

  const [marcas, setMarcas] = useState<Opcao[]>([]);
  const [modelos, setModelos] = useState<Opcao[]>([]);
  const [anos, setAnos] = useState<Opcao[]>([]);
  const [sel, setSel] = useState({ marca: "", modelo: "", ano: "" });
  const [filtro, setFiltro] = useState("");
  const [carregando, setCarregando] = useState("");
  const [erroFipe, setErroFipe] = useState("");
  const [fipeInfo, setFipeInfo] = useState("");

  const run = async (rotulo: string, f: () => Promise<void>) => {
    setCarregando(rotulo); setErroFipe("");
    try { await f(); } catch (err: any) { setErroFipe(err.message); } finally { setCarregando(""); }
  };
  useEffect(() => {
    setMarcas([]); setModelos([]); setAnos([]); setSel({ marca: "", modelo: "", ano: "" });
    run("marcas", async () => setMarcas(await fipe<Opcao[]>(`/${TIPO_API[tipo]}/brands`)));
  }, [tipo]);
  const modelosFiltrados = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? modelos.filter(m => m.name.toLowerCase().includes(f)) : modelos;
  }, [modelos, filtro]);

  const escolherMarca = (code: string) => {
    setSel({ marca: code, modelo: "", ano: "" }); setModelos([]); setAnos([]); setFiltro("");
    if (code) run("modelos", async () => setModelos(await fipe<Opcao[]>(`/${TIPO_API[tipo]}/brands/${code}/models`)));
  };
  const escolherModelo = (code: string) => {
    setSel(s => ({ ...s, modelo: code, ano: "" })); setAnos([]);
    if (code) run("anos", async () => setAnos(await fipe<Opcao[]>(`/${TIPO_API[tipo]}/brands/${sel.marca}/models/${code}/years`)));
  };
  const escolherAno = (code: string) => {
    setSel(s => ({ ...s, ano: code }));
    if (code) run("valor", async () => {
      const i = await fipe<{ brand: string; model: string; modelYear: number; price: string; codeFipe: string; referenceMonth: string }>(`/${TIPO_API[tipo]}/brands/${sel.marca}/models/${sel.modelo}/years/${code}`);
      setMarca(i.brand); setModelo(i.model); setAno(i.modelYear === 32000 ? String(new Date().getFullYear()) : String(i.modelYear));
      setValor(i.price.replace(/[^\d,.]/g, "")); setFipeInfo(`FIPE ${i.codeFipe} · referência ${i.referenceMonth.trim()}`);
    });
  };

  const Erro = ({ k }: { k: string }) => e[k] ? <p className="mt-1 text-xs font-medium text-alerta">{e[k]}</p> : null;

  return (
    <form onSubmit={ev => { ev.preventDefault(); const fd = new FormData(ev.currentTarget); startTransition(() => enviar(fd)); }} className="space-y-6">
      <section className="card p-5 sm:p-6">
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><span className="grid place-items-center h-7 w-7 rounded-full bg-farol-claro text-sm">1</span>Cliente</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="rotulo" htmlFor="cliente_nome">Nome completo</label>
            <input id="cliente_nome" name="cliente_nome" defaultValue={inicial.cliente_nome} className="campo" autoComplete="off" /><Erro k="cliente_nome" /></div>
          <div><label className="rotulo" htmlFor="cliente_celular">Celular (WhatsApp)</label>
            <input id="cliente_celular" name="cliente_celular" inputMode="tel" placeholder="(11) 91234-5678" value={celular} onChange={ev => setCelular(celularBR(ev.target.value))} className="campo" /><Erro k="cliente_celular" /></div>
          <div><label className="rotulo" htmlFor="cliente_email">E-mail <span className="font-normal text-tinta/45">(opcional)</span></label>
            <input id="cliente_email" name="cliente_email" type="email" defaultValue={inicial.cliente_email ?? ""} className="campo" /><Erro k="cliente_email" /></div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><span className="grid place-items-center h-7 w-7 rounded-full bg-farol-claro text-sm">2</span>Veículo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><span className="rotulo">Tipo</span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-papel p-1 border border-linha">
              {[["carro", "Carro"], ["moto", "Moto"], ["caminhao", "Caminhão"]].map(([v, n]) => (
                <button type="button" key={v} onClick={() => setTipo(v)} className={`h-9 rounded-lg text-sm font-semibold cursor-pointer ${tipo === v ? "bg-cartao shadow-sm" : "text-tinta/55"}`}>{n}</button>
              ))}
            </div><input type="hidden" name="tipo" value={tipo} /><Erro k="tipo" /></div>
          <div><label className="rotulo" htmlFor="placa">Placa <span className="font-normal text-tinta/45">(opcional)</span></label>
            <input id="placa" name="placa" defaultValue={inicial.placa ?? ""} placeholder="ABC1D23" className="campo uppercase" maxLength={8} /><Erro k="placa" /></div>
        </div>

        <div className="mt-5 rounded-xl border border-dashed border-linha bg-papel/60 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-sm font-bold">Buscar na tabela FIPE</p>
            {carregando && <span className="text-xs text-tinta/55">carregando {carregando}…</span>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select aria-label="Marca na FIPE" className="campo" value={sel.marca} onChange={ev => escolherMarca(ev.target.value)} disabled={!marcas.length}>
              <option value="">{marcas.length ? "Marca" : "Marcas…"}</option>{marcas.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
            </select>
            <div className="space-y-2">
              {modelos.length > 12 && <input aria-label="Filtrar modelos" className="campo-sm" placeholder="Filtrar modelo…" value={filtro} onChange={ev => setFiltro(ev.target.value)} />}
              <select aria-label="Modelo na FIPE" className="campo" value={sel.modelo} onChange={ev => escolherModelo(ev.target.value)} disabled={!modelos.length}>
                <option value="">Modelo {modelos.length ? `(${modelosFiltrados.length})` : ""}</option>{modelosFiltrados.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
              </select>
            </div>
            <select aria-label="Ano na FIPE" className="campo" value={sel.ano} onChange={ev => escolherAno(ev.target.value)} disabled={!anos.length}>
              <option value="">Ano</option>{anos.map(m => <option key={m.code} value={m.code}>{m.name.replace("32000", "Zero km")}</option>)}
            </select>
          </div>
          {erroFipe && <p className="mt-2 text-xs font-medium text-alerta">{erroFipe}</p>}
          {fipeInfo && !erroFipe && <p className="mt-2 text-xs text-mar font-semibold">✓ Dados preenchidos pela {fipeInfo}</p>}
          <p className="mt-2 text-xs text-tinta/50">Ou preencha os campos abaixo à mão.</p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="rotulo" htmlFor="marca">Marca</label><input id="marca" name="marca" value={marca} onChange={ev => setMarca(ev.target.value)} className="campo" placeholder="Ex.: Hyundai" /><Erro k="marca" /></div>
          <div><label className="rotulo" htmlFor="modelo">Modelo (como na FIPE)</label><input id="modelo" name="modelo" value={modelo} onChange={ev => setModelo(ev.target.value)} className="campo" placeholder="Ex.: Creta Attitude 1.6 16V Flex Aut." /><Erro k="modelo" /></div>
          <div><label className="rotulo" htmlFor="ano_modelo">Ano modelo</label><input id="ano_modelo" name="ano_modelo" inputMode="numeric" value={ano} onChange={ev => setAno(ev.target.value.replace(/\D/g, "").slice(0, 4))} className="campo" placeholder="2018" /><Erro k="ano_modelo" /></div>
          <div><label className="rotulo" htmlFor="valor_fipe">Valor FIPE (R$)</label><input id="valor_fipe" name="valor_fipe" inputMode="decimal" value={valor} onChange={ev => setValor(ev.target.value)} className="campo num" placeholder="77.829,00" /><Erro k="valor_fipe" /></div>
          <div className="sm:col-span-2"><label className="rotulo" htmlFor="uf">Estado onde o veículo circula</label>
            <select id="uf" name="uf" defaultValue={inicial.uf ?? ""} className="campo"><option value="">Escolha o estado</option>{UFS.map(u => <option key={u} value={u}>{NOME_UF[u]} ({u})</option>)}</select><Erro k="uf" /></div>
          {bases && bases.length > 0 && (
            <div className="sm:col-span-2"><label className="rotulo" htmlFor="base">Base (equipe de vendas)</label>
              <select id="base" name="base" defaultValue={baseAtual ?? ""} className="campo">{bases.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></div>
          )}
        </div>
      </section>

      {estado?.erro && <p className="text-sm text-alerta bg-alerta-claro rounded-lg px-3 py-2">{estado.erro}</p>}
      {Object.keys(e).length > 0 && <p className="text-sm text-alerta">Confira os campos destacados.</p>}
      <div className="flex justify-end"><button className="btn-farol w-full sm:w-auto px-6" disabled={pendente}>{pendente ? "Salvando…" : textoBotao}</button></div>
    </form>
  );
}
