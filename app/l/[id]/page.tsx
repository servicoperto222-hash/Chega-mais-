"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Loja() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [loja, setLoja] = useState<any>(null);
  const [itens, setItens] = useState<any[]>([]);
  const [taxa, setTaxa] = useState<number | null>(null);
  const [car, setCar] = useState<Record<string, { qtd: number; obs: string }>>({});
  const [msg, setMsg] = useState("Carregando...");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    try { setCar(JSON.parse(localStorage.getItem(`car-${id}`) ?? "{}")); } catch {}
    (async () => {
      const l = await supabase?.from("stores").select("*").eq("id", id).maybeSingle();
      if (!l?.data) return setMsg("Loja não encontrada.");
      setLoja(l.data);
      setItens((await supabase!.from("products").select("*").eq("store_id", id).eq("disponivel", true).order("nome")).data ?? []);
      setTaxa((await supabase!.from("config").select("taxa_centavos").single()).data?.taxa_centavos ?? null);
      setMsg("");
    })();
  }, [id]);

  function mudar(pid: string, v: { qtd: number; obs: string }) {
    const novo = { ...car, [pid]: v };
    if (v.qtd < 1) delete novo[pid];
    setCar(novo);
    try { localStorage.setItem(`car-${id}`, JSON.stringify(novo)); } catch {}
  }
  const escolhidos = itens.filter(p => car[p.id]);
  const subtotal = escolhidos.reduce((s, p) => s + car[p.id].qtd * (p.promo_centavos ?? p.preco_centavos), 0);

  if (!loja) return <main className="auth"><p>{msg}</p><Link href="/">Início</Link></main>;
  return <main className="auth painel">
    <Link href="/">Início</Link>
    {loja.capa_url && <img className="capa" src={loja.capa_url} alt="" />}
    <h1>{loja.nome}</h1><p>{loja.descricao}</p>
    {itens.length === 0 && <p>Nenhum produto disponível.</p>}
    {itens.map(p => <article key={p.id}>
      {p.foto_url && <img className="thumb" src={p.foto_url} alt="" />}
      <p><b>{p.nome}</b> {p.promo_centavos && <s>{reais(p.preco_centavos)}</s>} {reais(p.promo_centavos ?? p.preco_centavos)}<br />{p.descricao}</p>
      <div className="linha">
        {car[p.id] && <><button aria-label="Diminuir" onClick={() => mudar(p.id, { ...car[p.id], qtd: car[p.id].qtd - 1 })}>−</button><b>{car[p.id].qtd}</b></>}
        <button aria-label={`Adicionar ${p.nome}`} onClick={() => mudar(p.id, { obs: car[p.id]?.obs ?? "", qtd: Math.min(50, (car[p.id]?.qtd ?? 0) + 1) })}>+</button>
      </div>
      {car[p.id] && <input placeholder="Observação (ex.: sem cebola)" maxLength={200} value={car[p.id].obs} onChange={e => mudar(p.id, { ...car[p.id], obs: e.target.value })} />}
    </article>)}
    {escolhidos.length > 0 && taxa !== null && <form onSubmit={async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      if (!(await supabase!.auth.getSession()).data.session) return router.push("/entrar");
      setEnviando(true);
      const { error } = await supabase!.rpc(f.get("pag") === "pix" ? "pedido_pix" : "criar_pedido", { loja: id, itens: escolhidos.map(p => ({ id: p.id, ...car[p.id] })), p_nome: f.get("nome"), p_tel: f.get("tel"), p_end: f.get("end"), ...(f.get("pag") === "pix" ? {} : { p_troco: f.get("troco") }) });
      if (error) { setEnviando(false); return setMsg(error.message); }
      try { localStorage.removeItem(`car-${id}`); } catch {}
      router.push("/pedidos");
    }}>
      <h2>Seu pedido</h2>
      <p>Produtos {reais(subtotal)}<br />Entrega {reais(taxa)}<br /><b>Total {reais(subtotal + taxa)}</b></p>
      <input name="nome" placeholder="Seu nome" required minLength={3} />
      <input name="tel" type="tel" placeholder="Telefone com DDD" required minLength={10} />
      <input name="end" placeholder="Rua, número, bairro, cidade" required minLength={10} />
      <label><input type="radio" name="pag" value="pix" defaultChecked /> Pix</label>
      <label><input type="radio" name="pag" value="dinheiro" /> Dinheiro na entrega</label>
      <input name="troco" placeholder="Troco para quanto? (opcional)" />
      <button disabled={enviando}>Confirmar pedido</button>
      <p role="alert">{msg}</p>
    </form>}
  </main>;
}
