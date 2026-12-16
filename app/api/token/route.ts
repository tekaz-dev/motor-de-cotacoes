import { NextResponse } from "next/server";
import { supabaseAnon } from "@/lib/supabase/server";

/** POST /api/token  { "email": "...", "senha": "..." }  →  { access_token, expira_em_segundos } */
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ erro: "json_invalido" }, { status: 400 }); }
  const { data, error } = await supabaseAnon().auth.signInWithPassword({ email: String(body?.email ?? ""), password: String(body?.senha ?? "") });
  if (error || !data.session) return NextResponse.json({ erro: "credenciais_invalidas" }, { status: 401 });
  return NextResponse.json({ access_token: data.session.access_token, token_type: "Bearer", expira_em_segundos: data.session.expires_in });
}
