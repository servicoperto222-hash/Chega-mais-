"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Pix({ pedido }: { pedido: number }) {
  const [d, setD] = useState<{ codigo?: string; img?: string; erro?: string }>({});
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const buscar = async () => {
      const token = (await supabase!.auth.getSession()).data.session?.access_token;
      const r = await fetch("/api/pix", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ pedido }) });
      if (r.status !== 404) setD(await r.json());
    };
    buscar();
    const t = setInterval(buscar, 10000);
    return () => clearInterval(t);
  }, [pedido]);
  if (!d.codigo) return <p>{d.erro ?? "Gerando Pix..."}</p>;
  return <div><img src={d.img} alt="QR Code Pix" width={220} />
    <button onClick={async () => { await navigator.clipboard.writeText(d.codigo!); setCopiado(true); }}>{copiado ? "Copiado" : "Copiar código Pix"}</button></div>;
}
