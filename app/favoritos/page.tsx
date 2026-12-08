"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { lerFavoritos } from "../Fav";

export default function Favoritos() {
  const [lojas, setLojas] = useState<any[] | null>(null);
  useEffect(() => {
    const ids = lerFavoritos();
    if (!supabase || !ids.length) return setLojas([]);
    supabase.from("stores").select("id,nome").in("id", ids).then(r => setLojas(r.data ?? []));
  }, []);
  return <main className="auth"><h1>Favoritos</h1>
    {!lojas ? <p>Carregando...</p> : !lojas.length ? <p>Toque no coração de uma loja para salvar aqui.</p> :
      lojas.map(l => <Link key={l.id} href={`/l/${l.id}`}>{l.nome}</Link>)}
    <Link href="/">Início</Link></main>;
}
