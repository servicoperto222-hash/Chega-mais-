"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Repasses() {
  const [lista, setLista] = useState<any[]>([]);
  const [msg, setMsg] = useState("Carregando...");
  const [confirmar, setConfirmar] = useState("");
  async function carregar() {
    const r = await supabase?.rpc("repasses");
    if (!r || r.error) return setMsg("Acesso restrito ao administrador.");
    setLista(r.data); setMsg(r.data.length ? "" : "Nada a acertar.");
  }
  useEffect(() => { carregar(); }, []);
  return <main className="auth painel">
    <Link href="/admin">Voltar</Link><h1>Repasses</h1><p role="status">{msg}</p>
    {lista.map(x => { const chave = x.tipo + x.alvo; return <article key={chave}>
      <h2>{x.nome} ({x.tipo})</h2>
      <p>{x.valor < 0 ? "Cobrar" : "Pagar"} <b>{reais(Math.abs(x.valor))}</b> · pedidos {x.pedidos.join(", ")}</p>
      <button onClick={async () => {
        if (confirmar !== chave) return setConfirmar(chave);
        const { error } = await supabase!.rpc("quitar", { p_tipo: x.tipo, ids: x.pedidos });
        if (error) return setMsg(error.message);
        setConfirmar(""); await carregar();
      }}>{confirmar === chave ? "Confirmar acerto" : "Marcar como acertado"}</button>
    </article>; })}
  </main>;
}
