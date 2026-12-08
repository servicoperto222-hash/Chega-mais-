"use client";
import Menu from "./Menu";
import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Entrar() {
  const [modo, setModo] = useState<"entrar" | "criar" | "recuperar">("entrar");
  const [msg, setMsg] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [area, setArea] = useState("");
  useEffect(() => {
    const ir = new URLSearchParams(location.search).get("ir") ?? "";
    const nome = ({ "/cliente": "cliente", "/loja": "lojista", "/entregador": "motoqueiro" } as Record<string, string>)[ir];
    if (nome) { setArea(nome); setModo("criar"); }
  }, []);
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_, s) => {
      const ir = new URLSearchParams(location.search).get("ir");
      if (s && ir && ["/cliente", "/loja", "/entregador", ir.startsWith("/l/") ? ir : ""].includes(ir)) location.replace(ir === "/cliente" ? "/" : ir);
      setEmail(s?.user.email ?? null);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return setMsg("Supabase ainda não configurado.");
    const f = new FormData(e.currentTarget);
    const mail = String(f.get("email")), password = String(f.get("senha") ?? "");
    setEnviando(true);
    const { error } = modo === "entrar" ? await supabase.auth.signInWithPassword({ email: mail, password })
      : modo === "criar" ? await supabase.auth.signUp({ email: mail, password, options: { emailRedirectTo: `${location.origin}/entrar${location.search}`, data: { nome: String(f.get("nome")).trim() } } })
      : await supabase.auth.resetPasswordForEmail(mail, { redirectTo: `${location.origin}/redefinir-senha` });
    setEnviando(false);
    setMsg(error ? "Não foi possível concluir. Confira os dados e tente novamente." : modo === "entrar" ? "" : "Confira seu e-mail para continuar.");
  }
  if (email) return <main className="auth"><h1>Sua conta</h1><p>{email}</p><Menu /><button onClick={() => supabase?.auth.signOut()}>Sair</button><Link href="/">Voltar ao início</Link></main>;
  return <main className="auth">
    <h1>{modo === "entrar" ? "Entrar" : modo === "criar" ? "Criar conta" : "Recuperar senha"}{area && ` · ${area}`}</h1>
    <form onSubmit={enviar}>
      {modo === "criar" && <input name="nome" placeholder="Nome completo" required minLength={3} />}
      <input name="email" type="email" placeholder="E-mail" required />
      {modo !== "recuperar" && <input name="senha" type="password" placeholder="Senha (mín. 8)" required minLength={8} />}
      <button disabled={enviando}>Continuar</button>
    </form>
    <p role="status">{msg}</p>
    {(["entrar", "criar", "recuperar"] as const).filter(m => m !== modo).map(m => <button className="link" key={m} onClick={() => { setModo(m); setMsg(""); }}>{{ entrar: "Já tenho conta", criar: "Criar conta", recuperar: "Esqueci a senha" }[m]}</button>)}
    <Link href="/">Voltar ao início</Link>
  </main>;
}
