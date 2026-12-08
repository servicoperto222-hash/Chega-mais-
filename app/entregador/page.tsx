"use client";
import Alerta from "./Alerta";
import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Entregador() {
  const [d, setD] = useState<{ uid?: string; eu?: any; livres: any[]; minhas: any[] } | null>(null);
  const [msg, setMsg] = useState("");
  async function carregar() {
    const uid = (await supabase?.auth.getUser())?.data.user?.id;
    if (!uid) return setD({ livres: [], minhas: [] });
    const [eu, livres, minhas] = await Promise.all([
      supabase!.from("couriers").select("*").eq("id", uid).maybeSingle(),
      supabase!.rpc("entregas_disponiveis"),
      supabase!.from("orders").select("*").eq("entregador_id", uid).order("id", { ascending: false }),
    ]);
    if (eu.error) return setMsg("Erro ao carregar.");
    setD({ uid, eu: eu.data, livres: livres.data ?? [], minhas: minhas.data ?? [] });
  }
  useEffect(() => { carregar(); const t = setInterval(carregar, 15000); return () => clearInterval(t); }, []);
  async function agir(p: PromiseLike<{ error: any }>) {
    const { error } = await p;
    setMsg(error ? error.message : "");
    await carregar();
  }
  async function cadastrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), doc = f.get("doc") as File;
    const doc_path = `${d!.uid}/${crypto.randomUUID()}`;
    const up = await supabase!.storage.from("documentos").upload(doc_path, doc, { contentType: doc.type });
    if (up.error) return setMsg("Falha no documento (JPG, PNG ou PDF até 5 MB).");
    await agir(supabase!.from("couriers").insert({ id: d!.uid, nome: f.get("nome"), telefone: f.get("tel"), cpf: String(f.get("cpf")).replace(/\D/g, ""), veiculo: f.get("veiculo"), doc_path }));
  }
  if (!d) return <main className="auth"><p>{msg || "Carregando..."}</p></main>;
  const entregues = d.minhas.filter(p => p.status === "entregue");
  return <main className="auth painel">
    <Link href="/">Início</Link><h1>Entregador</h1><p role="status">{msg}</p>
    {!d.uid ? <Link href="/entrar?ir=/entregador">Criar conta ou entrar para ser entregador</Link> : !d.eu ? <form onSubmit={cadastrar}>
      <input name="nome" placeholder="Nome completo" required minLength={3} />
      <input name="tel" type="tel" placeholder="Telefone com DDD" required minLength={10} />
      <input name="cpf" inputMode="numeric" placeholder="CPF" required minLength={11} />
      <input name="veiculo" placeholder="Veículo e placa" required />
      <label>Documento (CNH ou RG) <input name="doc" type="file" accept="image/jpeg,image/png,application/pdf" required /></label>
      <button>Enviar cadastro</button>
    </form> : !d.eu.aprovado ? <p>Cadastro aguardando aprovação.</p> : <>
      <button onClick={() => agir(supabase!.from("couriers").update({ online: !d.eu.online }).eq("id", d.uid!))}>{d.eu.online ? "Online (tocar para sair)" : "Offline (tocar para ficar online)"}</button>
      <p>Ganhos: <b>{reais(entregues.reduce((s, p) => s + p.taxa_centavos, 0))}</b> em {entregues.length} entrega(s)</p>
      <h2>Disponíveis</h2><Alerta ids={d.livres.map(p => p.id)} />
      {d.livres.length === 0 && <p>Nenhuma no momento.</p>}
      {d.livres.map(p => <article key={p.id}><p><b>#{p.id} {p.loja}</b><br />Retirar: {p.retirada}<br />Você ganha {reais(p.taxa)}</p><button onClick={() => agir(supabase!.rpc("aceitar_entrega", { pedido: p.id }))}>Aceitar</button></article>)}
      <h2>Minhas entregas</h2>
      {d.minhas.map(p => <article key={p.id}><p><b>#{p.id}</b> · {p.status}<br />{p.nome} · {p.telefone}<br />{p.endereco}<br />{p.pago ? "Já pago por Pix, não cobrar" : `Receber ${reais(p.total_centavos)}`} {p.troco && `(troco para ${p.troco})`}</p>
        {p.status === "preparando" && <button onClick={() => agir(supabase!.rpc("mudar_status", { pedido: p.id, novo: "saiu" }))}>Retirei o pedido</button>}
        {p.status === "saiu" && <button onClick={() => agir(supabase!.rpc("mudar_status", { pedido: p.id, novo: "entregue" }))}>Entreguei</button>}
      </article>)}
    </>}
  </main>;
}
