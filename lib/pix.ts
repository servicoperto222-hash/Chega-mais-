// Somente no servidor: usa chaves secretas.
import { createClient } from "@supabase/supabase-js";
export const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export async function abacate(path: string, body?: unknown) {
  const r = await fetch(`https://api.abacatepay.com/v2/transparents/${path}`, {
    method: body ? "POST" : "GET", cache: "no-store", body: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: `Bearer ${process.env.ABACATEPAY_API_KEY}`, "Content-Type": "application/json" },
  });
  const j = await r.json();
  if (!r.ok || !j.data) throw new Error("AbacatePay");
  return j.data;
}

// A confirmação sempre consulta a AbacatePay; nunca confia no que o navegador ou o webhook dizem.
export async function conferir(id: string, pedido: number) {
  const { status } = await abacate(`check?id=${encodeURIComponent(id)}`);
  if (status === "PAID") {
    const { error } = await db().from("orders").update({ pago: true, status: "novo" }).eq("id", pedido).eq("status", "aguardando");
    if (error) throw error;
  } else if (status === "EXPIRED") await db().from("pix").delete().eq("id", id);
  return status as string;
}
