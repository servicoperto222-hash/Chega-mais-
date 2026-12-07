import { db, conferir } from "../../../../lib/pix";

export async function POST(req: Request) {
  const id = (await req.text()).match(/pix_char_[A-Za-z0-9_]+/)?.[0];
  if (!id) return new Response("ignorado");
  try {
    const p = (await db().from("pix").select("order_id").eq("id", id).maybeSingle()).data;
    if (p) await conferir(id, p.order_id);
    return new Response("ok");
  } catch {
    return new Response("tentar novamente", { status: 500 });
  }
}
