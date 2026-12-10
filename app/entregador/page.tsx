"use client";
import { useEffect, useRef, useState, FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import Alerta from "./Alerta";
import Mapa from "./Mapa";

type P = [number, number];
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dist = (a: P, b: P) => { const r = (x: number) => (x * Math.PI) / 180, h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const cache = new Map<string, P | null>();
let fila: Promise<unknown> = Promise.resolve();
function geo(q: string): Promise<P | null> {
  if (cache.has(q)) return Promise.resolve(cache.get(q)!);
  const p = fila.then(async () => {
    try {
      const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`)).json();
      const v: P | null = r[0] ? [Number(r[0].lat), Number(r[0].lon)] : null;
      cache.set(q, v); return v;
    } catch { return null; } finally { await new Promise(x => setTimeout(x, 1100)); }
  });
  fila = p; return p;
}
const erroGps = (c: number) => c === 1 ? "Permita a localização no navegador para receber entregas." : c === 2 ? "Sinal de GPS indisponível." : "O GPS demorou a responder.";

export default function Entregador() {
  const [d, setD] = useState<{ uid?: string; eu?: any; livres: any[]; minhas: any[]; lojas: any } | null>(null);
  const [msg, setMsg] = useState("");
  const [pos, setPos] = useState<P | null>(null);
  const [alvo, setAlvo] = useState<P | null>(null);
  const [rota, setRota] = useState<{ linha: P[]; km: number; min: number } | null>(null);
  const [recusadas, setRecusadas] = useState<number[]>([]);
  const [ate, setAte] = useState<Record<number, number>>({});
  const ultimo = useRef(0);
  const posRef = useRef<P | null>(null);

  async function carregar() {
    const uid = (await supabase?.auth.getUser())?.data.user?.id;
    if (!uid) return setD({ livres: [], minhas: [], lojas: {} });
    const [eu, livres, minhas] = await Promise.all([
      supabase!.from("couriers").select("*").eq("id", uid).maybeSingle(),
      supabase!.rpc("entregas_disponiveis"),
      supabase!.from("orders").select("*").eq("entregador_id", uid).order("id", { ascending: false }),
    ]);
    if (eu.error) return setMsg("Erro ao carregar.");
    const ids = [...new Set((minhas.data ?? []).map((p: any) => p.store_id))];
    const lojas = ids.length ? Object.fromEntries(((await supabase!.from("stores").select("id,nome,endereco,cidade").in("id", ids)).data ?? []).map((l: any) => [l.id, l])) : {};
    setD({ uid, eu: eu.data, livres: livres.data ?? [], minhas: minhas.data ?? [], lojas });
  }
  useEffect(() => {
    try { setRecusadas(JSON.parse(localStorage.getItem("recusadas") ?? "[]")); } catch {}
    carregar(); const t = setInterval(carregar, 15000); return () => clearInterval(t);
  }, []);

  const online = !!d?.eu?.online;
  useEffect(() => {
    if (!online || !navigator.geolocation) return;
    const w = navigator.geolocation.watchPosition(p => {
      const v: P = [p.coords.latitude, p.coords.longitude];
      posRef.current = v; setPos(v); setMsg("");
      if (Date.now() - ultimo.current > 15000) { ultimo.current = Date.now(); supabase!.rpc("atualizar_posicao", { p_lat: v[0], p_lng: v[1] }); }
    }, e => setMsg(erroGps(e.code)), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(w);
  }, [online]);
  useEffect(() => { if (!online) { setPos(null); setRota(null); } }, [online]);

  const ativa = d?.minhas.find(p => ["aceito", "preparando", "saiu"].includes(p.status));
  const loja = ativa && d?.lojas[ativa.store_id];
  const destino = ativa ? (ativa.status === "saiu" ? ativa.endereco : `${loja?.endereco ?? ""} ${loja?.cidade ?? ""}`) : "";
  useEffect(() => { setAlvo(null); if (destino.trim()) geo(`${destino}, Pedro Canário, ES`).then(setAlvo); }, [destino]);
  useEffect(() => {
    const calcular = async () => {
      const a = posRef.current; if (!a || !alvo) return setRota(null);
      try {
        const j = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${alvo[1]},${alvo[0]}?overview=full&geometries=geojson`)).json();
        const r = j.routes?.[0];
        setRota(r ? { linha: r.geometry.coordinates.map((c: number[]) => [c[1], c[0]] as P), km: r.distance / 1000, min: Math.round(r.duration / 60) } : null);
      } catch { setRota(null); }
    };
    calcular(); const t = setInterval(calcular, 30000); return () => clearInterval(t);
  }, [alvo, !!pos]);
  useEffect(() => {
    if (!pos || !d) return;
    d.livres.forEach(p => geo(`${p.retirada}, Pedro Canário, ES`).then(c => c && setAte(x => ({ ...x, [p.id]: dist(posRef.current ?? pos, c) }))));
  }, [d?.livres.map(p => p.id).join(), !!pos]);

  async function agir(p: PromiseLike<{ error: any }>) { const { error } = await p; setMsg(error ? error.message : ""); await carregar(); }
  async function cadastrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), doc = f.get("doc") as File, doc_path = `${d!.uid}/${crypto.randomUUID()}`;
    const up = await supabase!.storage.from("documentos").upload(doc_path, doc, { contentType: doc.type });
    if (up.error) return setMsg("Falha no documento (JPG, PNG ou PDF até 5 MB).");
    await agir(supabase!.from("couriers").insert({ id: d!.uid, nome: f.get("nome"), telefone: f.get("tel"), cpf: String(f.get("cpf")).replace(/\D/g, ""), veiculo: f.get("veiculo"), doc_path }));
  }
  function ficarOnline() {
    if (online) return agir(supabase!.from("couriers").update({ online: false }).eq("id", d!.uid!));
    if (!navigator.geolocation) return setMsg("Este aparelho não tem GPS.");
    if (confirm("Compartilhar sua localização enquanto estiver online? Ela só é enviada com o app aberto e é apagada ao ficar offline.")) agir(supabase!.from("couriers").update({ online: true }).eq("id", d!.uid!));
  }

  if (!d) return <main className="auth"><p>{msg || "Carregando..."}</p></main>;
  const entregues = d.minhas.filter(p => p.status === "entregue");
  const soma = (desde: Date) => reais(entregues.filter(p => new Date(p.entregue_em ?? p.criado_em) >= desde).reduce((s, p) => s + p.taxa_centavos, 0));
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const semana = new Date(hoje); semana.setDate(semana.getDate() - 6);
  const mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const livres = d.livres.filter(p => !recusadas.includes(p.id)).sort((a, b) => (ate[a.id] ?? 999) - (ate[b.id] ?? 999));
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
      <button onClick={ficarOnline}>{online ? "Online · tocar para ficar offline" : "Offline · tocar para ficar online"}</button>
      <p>Ganhos: hoje <b>{soma(hoje)}</b> · 7 dias <b>{soma(semana)}</b> · mês <b>{soma(mes)}</b></p>
      {online && <Mapa eu={pos} alvo={alvo} linha={rota?.linha ?? []} />}
      {online && !pos && !msg && <p>Buscando sinal de GPS...</p>}
      {ativa && <article>
        <h2>Entrega #{ativa.id}</h2>
        <p>{ativa.status === "saiu" ? "Levar ao cliente" : "Retirar na loja"}: <b>{ativa.status === "saiu" ? ativa.endereco : loja?.nome}</b><br />{destino}</p>
        {rota && <p><b>{rota.km.toFixed(1)} km</b> · chegada em cerca de <b>{rota.min} min</b></p>}
        {online && destino && !alvo && <p>Não achei esse endereço no mapa. Use a navegação com o endereço digitado.</p>}
        {ativa.status === "saiu" && <p>{ativa.nome} · <a href={`tel:${ativa.telefone}`}>{ativa.telefone}</a><br />{ativa.pago ? "Já pago por Pix, não cobrar" : `Receber ${reais(ativa.total_centavos)}${ativa.troco ? ` (troco para ${ativa.troco})` : ""}`}</p>}
        <div className="linha">
          <a className="opcao" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${alvo ? alvo.join(",") : encodeURIComponent(destino + ", Pedro Canário ES")}`}>Navegar</a>
          {alvo && <a className="opcao" target="_blank" rel="noreferrer" href={`https://waze.com/ul?ll=${alvo.join(",")}&navigate=yes`}>Waze</a>}
        </div>
        {ativa.status === "aceito" && <p>Aguardando a loja preparar o pedido.</p>}
        {ativa.status === "preparando" && <button onClick={() => agir(supabase!.rpc("mudar_status", { pedido: ativa.id, novo: "saiu" }))}>Confirmar retirada</button>}
        {ativa.status === "saiu" && <button onClick={() => agir(supabase!.rpc("mudar_status", { pedido: ativa.id, novo: "entregue" }))}>Confirmar entrega concluída</button>}
      </article>}
      <h2>Disponíveis</h2>
      {!online ? <p>Fique online para receber entregas.</p> : <>
        <Alerta ids={livres.map(p => p.id)} />
        {livres.length === 0 && <p>Nenhuma no momento.</p>}
        {livres.map(p => <article key={p.id}><p><b>#{p.id} {p.loja}</b><br />Retirar: {p.retirada}{ate[p.id] != null && <><br />A {ate[p.id].toFixed(1)} km de você</>}<br />Você ganha {reais(p.taxa)}</p>
          <div className="linha"><button onClick={() => agir(supabase!.rpc("aceitar_entrega", { pedido: p.id }))}>Aceitar</button>
            <button onClick={() => { const n = [...recusadas, p.id]; setRecusadas(n); try { localStorage.setItem("recusadas", JSON.stringify(n)); } catch {} }}>Recusar</button></div></article>)}</>}
      <h2>Histórico</h2>
      {entregues.length === 0 && <p>Nenhuma entrega concluída.</p>}
      {entregues.slice(0, 30).map(p => <p key={p.id}>#{p.id} · {new Date(p.entregue_em ?? p.criado_em).toLocaleString("pt-BR")} · {reais(p.taxa_centavos)}</p>)}
    </>}
  </main>;
}
