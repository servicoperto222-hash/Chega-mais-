"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Redefinir() {
  const [msg, setMsg] = useState("");
  return <main className="auth"><h1>Nova senha</h1>
    <form onSubmit={async e => {
      e.preventDefault();
      const password = String(new FormData(e.currentTarget).get("senha"));
      const r = await supabase?.auth.updateUser({ password });
      setMsg(!r || r.error ? "Link inválido ou expirado. Peça outro." : "Senha alterada.");
    }}><input name="senha" type="password" placeholder="Nova senha (mín. 8)" required minLength={8} /><button>Salvar</button></form>
    <p role="status">{msg}</p><Link href="/entrar">Ir para o login</Link></main>;
}
