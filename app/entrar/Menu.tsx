"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Menu() {
  const [area, setArea] = useState<string[] | null>(null);
  useEffect(() => {
    (async () => {
      const id = (await supabase!.auth.getUser()).data.user?.id;
      if (!id) return;
      const [p, l, e] = await Promise.all([
        supabase!.from("profiles").select("papel").eq("id", id).maybeSingle(),
        supabase!.from("stores").select("id").eq("owner_id", id).maybeSingle(),
        supabase!.from("couriers").select("id").eq("id", id).maybeSingle(),
      ]);
      setArea(p.data?.papel === "admin" ? ["/admin", "Administração"]
        : l.data ? ["/loja", "Painel da loja"]
        : e.data ? ["/entregador", "Minhas entregas"]
        : ["/pedidos", "Meus pedidos"]);
    })();
  }, []);
  return area ? <Link className="opcao" href={area[0]}>{area[1]}</Link> : <p>Carregando...</p>;
}
