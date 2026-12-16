import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import { carregarDados } from "@/lib/dados";
import { cotar } from "@/lib/engine/cotar";
import type { Entrada } from "@/lib/engine/types";

/**
 * POST /api/cotar — roda o motor com as tabelas do banco, sem gravar nada.
 * Corpo: uma entrada no formato de casos_de_conferencia[].entrada, ou uma lista delas
 *        (aceita também o caso inteiro, { "entrada": {...} }).
 * Autenticação: header "Authorization: Bearer <access_token>" (de /api/token) ou a sessão do navegador.
 */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  const token = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : null;
  const sb = token
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } },
      })
    : await supabaseServer();
  const { data: { user } } = token ? await sb.auth.getUser(token) : await sb.auth.getUser();
  if (!user) return NextResponse.json({ erro: "nao_autenticado", mensagem: "Envie Authorization: Bearer <token> (POST /api/token)" }, { status: 401 });

  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ erro: "json_invalido" }, { status: 400 }); }
  const lista: any[] = Array.isArray(body) ? body : [body];
  if (!lista.length || lista.length > 100) return NextResponse.json({ erro: "envie de 1 a 100 entradas" }, { status: 400 });

  const { dados, getLista } = await carregarDados(sb);
  const cache = new Map<string, any>();
  const getListaCache = async (id: string) => { if (!cache.has(id)) cache.set(id, await getLista(id)); return cache.get(id); };
  const resultados = await Promise.all(lista.map(item => cotar((item?.entrada ?? item) as Entrada, dados, getListaCache)));
  return NextResponse.json(Array.isArray(body) ? resultados : resultados[0]);
}
