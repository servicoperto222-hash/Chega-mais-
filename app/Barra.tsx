"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Zap, ShoppingBag, UserRound } from "lucide-react";

const itens = [["/", "Início", Home], ["/descubra", "Descubra", Compass], ["/agora", "Agora", Zap], ["/pedidos", "Pedidos", ShoppingBag], ["/entrar", "Perfil", UserRound]] as const;

export default function Barra() {
  const rota = usePathname();
  return <><div className="c-folga" /><nav className="c-barra">{itens.map(([href, nome, Icone]) =>
    <Link key={href} href={href} className={(rota === href ? "on " : "") + (nome === "Agora" ? "centro" : "")}><Icone size={nome === "Agora" ? 30 : 24} />{nome}</Link>)}</nav></>;
}
