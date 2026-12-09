import Link from "next/link";
import { Store } from "lucide-react";
import Fav from "./Fav";
import { aberto } from "./aberto";

export default function Cartao({ l, taxa }: { l: any; taxa?: number }) {
  const ab = aberto(l.horarios);
  return <article>
    <Link href={`/l/${l.id}`}>
      <div className="c-capa">{l.capa_url && <img src={l.capa_url} alt="" />}{l.logo_url ? <img className="c-marca" src={l.logo_url} alt="" /> : <Store className="c-marca" />}</div>
      <b>{l.nome}</b><small>{l.descricao || l.cidade}</small>
      <span>{ab === null ? "" : ab ? "Aberto agora" : "Fechado"}{taxa != null && ` · Entrega ${(taxa / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`}</span>
    </Link>
    <Fav id={l.id} />
  </article>;
}
