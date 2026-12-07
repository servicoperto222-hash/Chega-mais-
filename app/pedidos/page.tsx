"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import Pix from "./Pix";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const nomes: Record<string, string> = { aguardando: "Aguardando pagamento", novo: "Aguardando a loja", aceito: "Aceito", preparando: "Em preparo", saiu: "Saiu para entrega", entregue: "Entregue", recusado: "Recusado", cancelado: "Cancelado" };
const proximo: Record<string, string[]> = { novo: ["aceito", "recusado"], aceito: ["preparando"], preparando: ["saiu"], saiu: ["entregue"] };
const acao: Record<string, string> = { aceito: "Aceitar", recusado: "Recusar", preparando: "Iniciar preparo", saiu: "Saiu para entrega", entregue: "Marcar entregue", cancelado: "Cancelar" };

export default function Pedidos() {
  const [lista, setLista] = useState<any[]>([]);
  const [daLoja, setDaLoja] = useState(false);
  const [msg, setMsg] = useState("Carregando...");

  useEffect(() => {
    const loja = location.search.includes("loja");
    setDaLoja(loja);
    let canal: any;
    let ativo = true;
    (async () => {
      const user = (await supabase?.auth.getUser())?.data.user;
      if (!user) return setMsg("Entre na sua conta para ver os pedidos.");
      const s = loja ? (await supabase!.from("stores").select("id").eq("owner_id", user.id).maybeSingle()).data : null;
      if (loja && !s) return setMsg("Cadastre sua loja primeiro.");
      const buscar = async () => {
        const q = supabase!.from("orders").select("*, order_items(*)").order("id", { ascending: false });
        const r = await (s ? q.eq("store_id", s.id) : q.eq("cliente_id", user.id));
        setLista((r.data ?? []).filter((p: any) => !loja || p.status !== "aguardando"));
        setMsg(r.error ? "Erro ao carregar." : r.data.length ? "" : "Nenhum pedido ainda.");
      };
      await buscar();
      if (ativo) canal = supabase!.channel("pedidos").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, buscar).subscribe();
    })();
    return () => { ativo = false; if (canal) supabase!.removeChannel(canal); };
  }, []);

  async function mudar(pedido: number, novo: string) {
    const { error } = await supabase!.rpc("mudar_status", { pedido, novo });
    if (error) setMsg(error.message);
  }

  return <main className="auth painel">
    <Link href={daLoja ? "/loja" : "/"}>Voltar</Link>
    <h1>{daLoja ? "Pedidos da loja" : "Meus pedidos"}</h1>
    {daLoja && <p>Vendas entregues (sem taxa): <b>{reais(lista.filter(p => p.status === "entregue").reduce((s, p) => s + p.total_centavos - p.taxa_centavos, 0))}</b> · Comissão da plataforma: <b>{reais(lista.filter(p => p.status === "entregue").reduce((s, p) => s + p.comissao_centavos, 0))}</b></p>}
    <p role="status">{msg}</p>
    {lista.map(p => <article key={p.id}>
      <h2>#{p.id} · {nomes[p.status]}</h2>
      <p>{new Date(p.criado_em).toLocaleString("pt-BR")}</p>
      {p.order_items.map((i: any) => <p key={i.id}>{i.qtd}× {i.nome}{i.obs && ` (${i.obs})`}</p>)}
      <p><b>{reais(p.total_centavos)}</b> {p.pagamento === "pix" ? (p.pago ? "pago por Pix" : "por Pix") : "em dinheiro"}{p.troco && `, troco para ${p.troco}`}</p>
      {!daLoja && p.status === "aguardando" && <Pix pedido={p.id} />}
      {daLoja && <p>{p.nome} · {p.telefone}<br />{p.endereco}</p>}
      <div className="linha">{(daLoja ? proximo[p.status] ?? [] : p.status === "novo" && !p.pago ? ["cancelado"] : []).map(n => <button key={n} onClick={() => mudar(p.id, n)}>{acao[n]}</button>)}</div>
    </article>)}
  </main>;
}
