import { Search, UserRound, ShoppingCart, Bike, MapPin, Clock3, ShieldCheck, Headphones, ChevronRight, Utensils, Pizza, Store, Pill, CupSoda, CakeSlice, Flower2, PawPrint, Zap } from "lucide-react";

import Link from "next/link";
import { supabase } from "../lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { q, cat } = await searchParams;
  const categories = (await supabase?.from("categories").select("id,nome,icone").order("id"))?.data ?? [];
  let query = supabase?.from("stores").select("id,nome,descricao,cidade,logo_url").eq("aprovado", true);
  if (q) query = query?.ilike("nome", `%${q}%`);
  if (cat && Number(cat)) query = query?.eq("category_id", Number(cat));
  const res = await query;
  const stores = res?.data ?? [];
  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/"><img src="/marca.png" alt="Chega Mais Delivery" height={60}/></a>
        <nav><a className="active" href="/">Início</a><a href="/cliente">Cliente</a><a href="/loja">Lojista</a><a href="/entregador">Entregador</a></nav>
        <div className="actions"><Link className="cart" href="/entrar"><UserRound size={17}/> Minha conta</Link></div>
      </header>

      <section className="hero">
        <div className="heroCopy">
          <span className="eyebrow">DELIVERY NA SUA REGIÃO</span>
          <h1>Chega Mais <em>Delivery</em></h1>
          <p className="slogan">Seu pedido, mais perto de você!</p>
          <div className="benefits"><span><Zap/> Entrega rápida</span><span><ShieldCheck/> Compra segura</span><span><ShoppingCart/> Várias opções</span></div>
          <form className="search" action="/"><Search/><input name="q" defaultValue={q} aria-label="Buscar" placeholder="Busque restaurantes, lojas..."/><button>Buscar</button></form>
        </div>
        <div className="heroArt"><img className="heroLogo" src="/logo.png" alt="Chega Mais Delivery: seu pedido, mais perto de você!"/></div>
      </section>

      <section className="categoryPanel" id="categorias">
        {categories.map((c) => <a className="category" href={`/?cat=${c.id}#lojas`} key={c.id}><span>{c.icone}</span><b>{c.nome}</b></a>)}
      </section>

      <section className="trustbar" id="sobre">
        <div><MapPin/><span><b>Atendimento</b><small>em Pedro Canário e região</small></span></div>
        <div><Clock3/><span><b>Entrega rápida</b><small>e prática</small></span></div>
        <div><ShieldCheck/><span><b>Seus dados</b><small>protegidos</small></span></div>
        <div><Headphones/><span><b>Suporte</b><small>quando precisar</small></span></div>
      </section>

      <section className="stores" id="lojas">
        <div className="sectionHeading"><h2>Estabelecimentos</h2><a href="/#lojas">Ver todos <ChevronRight size={16}/></a></div>
        {!res || res.error ? <p>Não foi possível carregar as lojas agora.</p> : stores.length === 0 ? <p>Nenhum estabelecimento encontrado.</p> :
        <div className="storeGrid">{stores.map((s) => <Link className="storeCard" href={`/l/${s.id}`} key={s.id}><div className="storePhoto pink">{s.logo_url ? <img src={s.logo_url} alt="" className="thumb"/> : <Store size={48}/>}</div><div className="storeInfo"><b>{s.nome}</b><small>{s.descricao}</small><div className="storeMeta"><span>{s.cidade}</span></div></div></Link>)}</div>}
      </section>

      <section className="appBanner"><div><span className="eyebrow">SEU DELIVERY FAVORITO</span><h2>Peça fácil. Receba rapidinho.</h2><p>Encontre seus lugares favoritos em um só aplicativo.</p><Link className="whiteButton" href="/entrar">Criar minha conta</Link>{" "}<Link className="whiteButton" href="/loja">Cadastrar minha loja</Link>{" "}<Link className="whiteButton" href="/entregador">Quero ser entregador</Link></div><div className="phone">📱<b>CHEGA MAIS</b><small>Seu pedido está a caminho!</small></div></section>

      <footer ><a className="brand footerBrand" href="#"><span className="brandIcon"><Bike size={30}/></span><span>CHEGA <b>MAIS</b><small>DELIVERY</small></span></a><p>Conectando você ao que há de melhor!</p><small>Pedro Canário – ES e região</small></footer>
    </main>
  );
}