"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ReceiptText, Heart, UserRound } from "lucide-react";

const itens = [["/", "Início", Home], ["/pedidos", "Pedidos", ReceiptText], ["/favoritos", "Favoritos", Heart], ["/entrar", "Perfil", UserRound]] as const;

export default function Barra() {
  const rota = usePathname();
  // a página da loja tem o carrinho no fim: a folga abaixo evita cobrir o botão
  return <><div className="c-folga" /><nav className="c-barra">{itens.map(([href, nome, Icone]) =>
    <Link key={href} href={href} className={rota === href ? "on" : ""}><Icone size={24} />{nome}</Link>)}</nav></>;
}
