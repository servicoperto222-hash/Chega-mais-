import { db, abacate, conferir } from "../../../lib/pix";

export async function POST(req: Request) {
  try {
    const s = db();
    const token = req.headers.get("authorization")?.replace("Bearer ", "") ?? "";
    const user = (await s.auth.getUser(token)).data.user;
    const { pedido } = await req.json();
    if (!user) return Response.json({ erro: "Entre na sua conta" }, { status: 401 });
    const o = (await s.from("orders").select("*").eq("id", pedido).eq("cliente_id", user.id).eq("status", "aguardando").maybeSingle()).data;
    if (!o) return Response.json({ erro: "Pedido não está aguardando pagamento" }, { status: 404 });
    let p = (await s.from("pix").select("*").eq("order_id", o.id).maybeSingle()).data;
    if (p) {
      const status = await conferir(p.id, o.id);
      if (status === "EXPIRED") p = null;
    }
    if (!p) {
      const c = await abacate("create", { method: "PIX", data: { amount: o.total_centavos, expiresIn: 3600, description: `Pedido ${o.id}`, externalId: String(o.id) } });
      p = { order_id: o.id, id: c.id, codigo: c.brCode, img: c.brCodeBase64 };
      const { error } = await s.from("pix").insert(p);
      if (error) throw error;
    }
    return Response.json({ codigo: p.codigo, img: p.img });
  } catch {
    return Response.json({ erro: "Não foi possível gerar o Pix agora" }, { status: 500 });
  }
}
