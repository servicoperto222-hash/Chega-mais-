import { Zap } from "lucide-react";
import { supabase } from "../../lib/supabase";
import Cartao from "../Cartao";
import { aberto } from "../aberto";

export const dynamic = "force-dynamic";
const sem = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const palavras: [string, string[]][] = [
  ["Lanches", ["lanche", "hamburguer", "burger", "x-", "salgado", "fome", "cachorro quente"]],
  ["Pizzarias", ["pizza", "calabresa"]], ["Restaurantes", ["almoco", "janta", "marmita", "prato", "comida", "restaurante", "fome"]],
  ["Mercados", ["mercado", "arroz", "feijao", "compras", "leite", "pao"]], ["Farmácias", ["remedio", "farmacia", "dor", "febre", "dipirona", "vitamina"]],
  ["Bebidas", ["bebida", "cerveja", "refrigerante", "agua", "suco", "gelada"]], ["Doces", ["doce", "bolo", "sorvete", "acai", "sobremesa", "chocolate"]],
  ["Flores", ["flor", "flores", "buque", "presente"]], ["Pet Shop", ["pet", "racao", "cachorro", "gato", "banho e tosa"]],
];

export default async function Agora({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 200);
  let achados: any[] = [];
  const taxa = (await supabase?.from("config").select("taxa_centavos").single())?.data?.taxa_centavos;
  if (q) {
    const t = sem(q);
    const cats = (await supabase?.from("categories").select("id,nome"))?.data ?? [];
    const idsCat = cats.filter(c => palavras.some(([n, ps]) => n === c.nome && ps.some(p => t.includes(p)))).map(c => c.id);
    const lojas = (await supabase?.from("stores").select("id,nome,descricao,cidade,logo_url,capa_url,horarios,category_id").eq("aprovado", true))?.data ?? [];
    const prods = (await supabase?.from("products").select("store_id").eq("disponivel", true).ilike("nome", `%${q.replace(/[%,]/g, " ")}%`))?.data ?? [];
    achados = lojas.filter(l => idsCat.includes(l.category_id) || sem(l.nome).includes(t) || prods.some(p => p.store_id === l.id))
      .sort((a, b) => Number(aberto(b.horarios) === true) - Number(aberto(a.horarios) === true));
  }
  return <main className="h-home"><h1><Zap fill="currentColor" /> Preciso agora</h1>
    <form action="/agora" className="h-agoraform"><textarea name="q" defaultValue={q} maxLength={200} rows={3} required placeholder="Escreva o que você precisa. Ex.: pizza para hoje, remédio para dor de cabeça, ração" /><button>Buscar</button></form>
    {q && (achados.length ? <><p>Encontrei {achados.length} opção(ões) para você, abertos primeiro:</p><div className="c-lojas">{achados.map(l => <Cartao key={l.id} l={l} taxa={taxa} />)}</div></> :
      <p className="h-vazio">Ainda não há estabelecimento cadastrado para isso. Profissionais e serviços chegam em breve.</p>)}
  </main>;
}
