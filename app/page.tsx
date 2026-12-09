import Link from "next/link";
import { Bell, MapPin, Search, Zap, ChevronRight, Utensils, ShoppingBag, Wrench, Bike, Flame, Compass } from "lucide-react";
import { supabase } from "../lib/supabase";
import Cartao from "./Cartao";

export const dynamic = "force-dynamic";
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function Home() {
  const lojas = (await supabase?.from("stores").select("id,nome,descricao,cidade,logo_url,capa_url,horarios").eq("aprovado", true).order("nome"))?.data ?? [];
  const taxa = (await supabase?.from("config").select("taxa_centavos").single())?.data?.taxa_centavos;
  const ofertas = ((await supabase?.from("products").select("id,nome,preco_centavos,promo_centavos,foto_url,store_id").eq("disponivel", true).not("promo_centavos", "is", null).limit(12))?.data ?? [])
    .map(p => ({ ...p, loja: lojas.find(l => l.id === p.store_id) })).filter(p => p.loja);
  return <main className="h-home">
    <header className="h-topo" style={{ backgroundImage: "linear-gradient(90deg,#fff 45%,#fff0 80%),url(/igreja.jpg)" }}>
      <div className="h-linha"><img src="/logo-rosa.png" alt="Chega+" /><Link href="/pedidos" aria-label="Meus pedidos"><Bell size={28} /></Link></div>
      <p className="h-local"><MapPin size={18} /> Pedro Canário - ES</p>
      <h1>Olá, seja bem-vindo!</h1><p>Sua cidade mais perto de você 💗</p>
    </header>
    <form action="/agora" className="h-busca"><Search size={22} /><input name="q" aria-label="Buscar" placeholder="O que você precisa hoje?" /></form>
    <Link href="/agora" className="h-agora"><Zap fill="currentColor" /> PRECISO AGORA <ChevronRight /></Link>
    <div className="h-grupos">
      <Link href="/descubra?grupo=comer"><Utensils size={34} />Comer</Link>
      <Link href="/descubra?grupo=comprar"><ShoppingBag size={34} />Comprar</Link>
      <div aria-disabled="true"><Wrench size={34} />Resolver<em>em breve</em></div>
      <div aria-disabled="true"><Bike size={34} />Entregar<em>em breve</em></div>
    </div>
    <div className="c-titulo"><h2><Flame color="#ff6a00" /> Ofertas perto de você</h2><Link href="/descubra">Ver todas <ChevronRight size={18} /></Link></div>
    {!ofertas.length ? <p className="h-vazio">Ainda não há ofertas. As lojas publicam promoções no painel.</p> :
      <div className="h-ofertas">{ofertas.map(p => <Link key={p.id} href={`/l/${p.store_id}`}>
        <div className="h-foto">{p.foto_url && <img src={p.foto_url} alt="" />}<span>{Math.round(100 - (100 * p.promo_centavos) / p.preco_centavos)}% OFF</span></div>
        <b>{p.nome}</b><small>{p.loja?.nome}</small><p>{reais(p.promo_centavos)} <s>{reais(p.preco_centavos)}</s></p>
      </Link>)}</div>}
    <Link href="/descubra" className="h-descubra" style={{ backgroundImage: "linear-gradient(90deg,#f7036c 45%,#f7036c00),url(/cidade.jpg)" }}>
      <Compass size={44} /><div><b>Descubra negócios da cidade</b><small>Explore lojas e serviços em Pedro Canário</small></div><span>Explorar <ChevronRight size={16} /></span>
    </Link>
    <div className="c-titulo"><h2>Estabelecimentos</h2><Link href="/descubra">Ver todos <ChevronRight size={18} /></Link></div>
    {!lojas.length ? <p className="h-vazio">Nenhum estabelecimento aprovado ainda.</p> : <div className="c-lojas">{lojas.slice(0, 6).map(l => <Cartao key={l.id} l={l} taxa={taxa} />)}</div>}
    <div className="c-parceiros"><Link href="/entrar?ir=/cliente">Sou cliente</Link><Link href="/entrar?ir=/loja">Cadastrar minha loja</Link><Link href="/entrar?ir=/entregador">Quero ser entregador</Link></div>
  </main>;
}
