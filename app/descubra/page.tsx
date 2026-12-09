import Link from "next/link";
import { supabase } from "../../lib/supabase";
import Cartao from "../Cartao";

export const dynamic = "force-dynamic";
const grupos: Record<string, string[]> = { comer: ["Lanches", "Pizzarias", "Restaurantes", "Doces", "Bebidas"], comprar: ["Mercados", "Farmácias", "Flores", "Pet Shop"] };

export default async function Descubra({ searchParams }: { searchParams: Promise<{ grupo?: string; cat?: string }> }) {
  const { grupo, cat } = await searchParams;
  const cats = (await supabase?.from("categories").select("id,nome").order("id"))?.data ?? [];
  const taxa = (await supabase?.from("config").select("taxa_centavos").single())?.data?.taxa_centavos;
  let lojas = (await supabase?.from("stores").select("id,nome,descricao,cidade,logo_url,capa_url,horarios,category_id").eq("aprovado", true).order("nome"))?.data ?? [];
  const ids = grupo && grupos[grupo] ? cats.filter(c => grupos[grupo].includes(c.nome)).map(c => c.id) : null;
  if (ids) lojas = lojas.filter(l => ids.includes(l.category_id));
  if (cat) lojas = lojas.filter(l => l.category_id === Number(cat));
  return <main className="h-home"><h1>Descubra</h1>
    <div className="h-chips"><Link href="/descubra" className={!grupo && !cat ? "on" : ""}>Todos</Link>{cats.map(c => <Link key={c.id} href={`/descubra?cat=${c.id}`} className={cat === String(c.id) ? "on" : ""}>{c.nome}</Link>)}</div>
    {!lojas.length ? <p className="h-vazio">Nenhum estabelecimento encontrado.</p> : <div className="c-lojas">{lojas.map(l => <Cartao key={l.id} l={l} taxa={taxa} />)}</div>}
    <p><Link href="/favoritos">Meus favoritos</Link></p></main>;
}
