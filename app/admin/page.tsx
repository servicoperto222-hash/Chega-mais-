"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Admin() {
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("Carregando...");
  async function carregar() {
    const r = await supabase?.rpc("admin_painel");
    if (!r || r.error) return setMsg("Acesso restrito ao administrador.");
    setD(r.data); setMsg("");
  }
  useEffect(() => { carregar(); }, []);
  async function definir(tipo: string, alvo: string, valor: boolean) {
    const { error } = await supabase!.rpc("admin_definir", { tipo, alvo, valor });
    if (error) return setMsg(error.message);
    await carregar();
  }
  async function verDoc(path: string) {
    const r = await supabase!.storage.from("documentos").createSignedUrl(path, 60);
    if (r.error) return setMsg("Não foi possível abrir o documento.");
    location.assign(r.data.signedUrl);
  }
  return <main className="auth painel">
    <Link href="/">Início</Link><h1>Administração</h1><p role="status">{msg}</p>
    {d && <Link href="/admin/repasses">Repasses e comissões</Link>}
    {d && <>
      {Object.entries(d.numeros).map(([k, v]) => <p key={k}>{k}: <b>{String(v)}</b></p>)}
      {[["loja", "Lojas", "Aprovar", "Suspender"], ["entregador", "Entregadores", "Aprovar", "Suspender"], ["usuario", "Usuários", "Desbloquear", "Bloquear"]].map(([tipo, titulo, sim, nao]) => <section key={tipo}>
        <h2>{titulo}</h2>
        {d[tipo].map((x: any) => <article key={x.id}><p>{x.nome}</p><div className="linha">
          {x.doc && <button onClick={() => verDoc(x.doc)}>Documento</button>}
          <button onClick={() => definir(tipo, x.id, !x.ok)}>{x.ok ? nao : sim}</button>
        </div></article>)}
      </section>)}
    </>}
  </main>;
}
