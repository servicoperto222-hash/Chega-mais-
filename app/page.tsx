import Link from "next/link";
import { Bell, Menu, MapPin, Search, Sandwich, Pizza, ConciergeBell, ShoppingBasket, Pill, CupSoda, CakeSlice, Flower2, PawPrint, Store, Star, Utensils, ChevronRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import Fav from "./Fav";

export const dynamic = "force-dynamic";

const icones: Record<string, typeof Store> = { Lanches: Sandwich, Pizzarias: Pizza, Restaurantes: ConciergeBell, Mercados: ShoppingBasket, "Farmácias": Pill, Bebidas: CupSoda, Doces: CakeSlice, Flores: Flower2, "Pet Shop": PawPrint };

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { q, cat } = await searchParams;
  const categorias = (await supabase?.from("categories").select("id,nome").order("id"))?.data ?? [];
  const taxa = (await supabase?.from("config").select("taxa_centavos").single())?.data?.taxa_centavos;
  const res = await supabase?.from("stores").select("id,nome,descricao,cidade,logo_url,capa_url,category_id").eq("aprovado", true).order("nome");
  let lojas = res?.data ?? [];
  if (cat) lojas = lojas.filter(l => l.category_id === Number(cat));
  if (q) {
    const termo = q.toLocaleLowerCase("pt-BR");
    const achados = (await supabase?.from("products").select("store_id").eq("disponivel", true).ilike("nome", `%${q}%`))?.data ?? [];
    lojas = lojas.filter(l => l.nome.toLocaleLowerCase("pt-BR").includes(termo) || achados.some(p => p.store_id === l.id));
  }
  return <main className="c-home">
    <header className="c-topo">
      <div className="c-linha">
        <Link href="/"><img src="/logo-chega.png" alt="Chega+" className="c-logo" /></Link>
        <div className="c-acoes">
          <Link href="/pedidos" aria-label="Meus pedidos"><Bell size={28} /></Link>
          <details><summary aria-label="Menu"><Menu size={32} /></summary>
            <nav><Link href="/entrar?ir=/cliente">Cliente</Link><Link href="/entrar?ir=/loja">Lojista</Link><Link href="/entrar?ir=/entregador">Entregador</Link><Link href="/entrar">Minha conta</Link></nav>
          </details>
        </div>
      </div>
      <p className="c-local"><MapPin size={18} /> Pedro Canário - ES</p>
      <form action="/" className="c-busca"><Search size={22} /><input name="q" defaultValue={q} aria-label="Buscar" placeholder="O que você deseja pedir?" /></form>
    </header>
    <a href="#lojas"><img className="c-banner" src="/banner.jpg" alt="Chega+ sua fome, mais rápido! Peça agora" /></a>
    <div className="c-titulo"><h2><Utensils /> Categorias</h2><Link href="/">Ver todas <ChevronRight size={18} /></Link></div>
    <div className="c-cats">{categorias.map(c => { const Icone = icones[c.nome] ?? Store; return <Link key={c.id} href={`/?cat=${c.id}#lojas`} className={cat === String(c.id) ? "on" : ""}><Icone size={34} /><b>{c.nome}</b></Link>; })}</div>
    <div className="c-titulo" id="lojas"><h2><Star fill="currentColor" /> Destaques</h2><Link href="/#lojas">Ver mais <ChevronRight size={18} /></Link></div>
    {!res || res.error ? <p>Não foi possível carregar as lojas agora.</p> : !lojas.length ? <p>Nenhum estabelecimento encontrado.</p> :
      <div className="c-lojas">{lojas.map(l => <article key={l.id}>
        <Link href={`/l/${l.id}`}>
          <div className="c-capa">{l.capa_url && <img src={l.capa_url} alt="" />}{l.logo_url ? <img className="c-marca" src={l.logo_url} alt="" /> : <Store className="c-marca" />}</div>
          <b>{l.nome}</b><small>{l.descricao || l.cidade}</small>
          {taxa != null && <span>Entrega {(taxa / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>}
        </Link>
        <Fav id={l.id} />
      </article>)}</div>}
    <a href="#lojas"><img className="c-banner" src="/faixa.jpg" alt="Entrega rápida e segura!" /></a>
    <div className="c-parceiros"><Link href="/entrar?ir=/loja">Cadastrar minha loja</Link><Link href="/entrar?ir=/entregador">Quero ser entregador</Link></div>
  </main>;
}
