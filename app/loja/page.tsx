"use client";
import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const dias = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const centavos = (v: string) => /^\d+([.,]\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v.trim().replace(",", ".")) * 100) : null;
const campo = (c?: number | null) => c ? (c / 100).toFixed(2).replace(".", ",") : "";

export default function Painel() {
  const [uid, setUid] = useState<string | null>(null);
  const [loja, setLoja] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [itens, setItens] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [pronto, setPronto] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    if (!supabase) return setPronto(true);
    const user = (await supabase.auth.getUser()).data.user;
    if (user) {
      setUid(user.id);
      setCats((await supabase.from("categories").select("*").order("id")).data ?? []);
      const r = await supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle();
      if (r.error) return setMsg("Erro ao carregar. Atualize a página.");
      setLoja(r.data);
      if (r.data) setItens((await supabase.from("products").select("*").eq("store_id", r.data.id).order("nome")).data ?? []);
    }
    setPronto(true);
  }
  useEffect(() => { carregar(); }, []);

  async function foto(f: FormDataEntryValue | null) {
    if (!(f instanceof File) || !f.size) return undefined;
    const path = `${uid}/${crypto.randomUUID()}`;
    const { error } = await supabase!.storage.from("fotos").upload(path, f, { contentType: f.type });
    if (error) throw error;
    return supabase!.storage.from("fotos").getPublicUrl(path).data.publicUrl;
  }

  async function executar(acao: () => PromiseLike<{ error: unknown }>) {
    setOcupado(true); setMsg("");
    try {
      const { error } = await acao();
      if (error) throw error;
      await carregar(); setMsg("Salvo.");
      return true;
    } catch { setMsg("Não foi possível salvar. Confira os dados (fotos até 2 MB)."); return false; }
    finally { setOcupado(false); }
  }

  async function salvarLoja(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const horarios: Record<string, { abre: string; fecha: string }> = {};
    for (let i = 0; i < 7; i++) {
      const abre = String(f.get(`a${i}`)), fecha = String(f.get(`f${i}`));
      if (!abre !== !fecha) return setMsg(`${dias[i]}: preencha abertura e fechamento.`);
      if (abre) horarios[i] = { abre, fecha };
    }
    await executar(async () => {
      const dados: any = { nome: String(f.get("nome")).trim(), descricao: String(f.get("descricao")), cidade: String(f.get("cidade")).trim(), category_id: Number(f.get("cat")), endereco: String(f.get("endereco")).trim(), entrega_propria: f.get("propria") === "on", horarios };
      const logo = await foto(f.get("logo")), capa = await foto(f.get("capa"));
      if (logo) dados.logo_url = logo;
      if (capa) dados.capa_url = capa;
      return loja ? supabase!.from("stores").update(dados).eq("id", loja.id) : supabase!.from("stores").insert({ ...dados, owner_id: uid });
    });
  }

  async function salvarProduto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const preco = centavos(String(f.get("preco"))), p = String(f.get("promo"));
    const promo = p ? centavos(p) : null;
    if (!preco || (p && (!promo || promo >= preco))) return setMsg("Use preços como 12,50. A promoção deve ser menor que o preço.");
    const ok = await executar(async () => {
      const dados: any = { nome: String(f.get("nome")).trim(), descricao: String(f.get("descricao")), preco_centavos: preco, promo_centavos: promo, disponivel: f.get("disp") === "on" };
      const url = await foto(f.get("foto"));
      if (url) dados.foto_url = url;
      return edit ? supabase!.from("products").update(dados).eq("id", edit.id) : supabase!.from("products").insert({ ...dados, store_id: loja.id });
    });
    if (ok) { setEdit(null); form.reset(); }
  }

  if (!pronto) return <main className="auth"><p>{msg || "Carregando..."}</p></main>;
  if (!uid) return <main className="auth"><h1>Área do lojista</h1><p>Crie sua conta ou entre para cadastrar sua loja.</p><Link href="/entrar?ir=/loja">Criar conta ou entrar</Link></main>;
  const imagem = { type: "file", accept: "image/jpeg,image/png,image/webp" };
  return <main className="auth painel">
    <Link href="/">Início</Link>
    <h1>{loja ? loja.nome : "Cadastre sua loja"}</h1>
    {loja && <p>{loja.aprovado ? "Loja aprovada e visível." : "Aguardando aprovação do administrador."}</p>}
    {loja && <Link href="/pedidos?loja=1">Pedidos e vendas</Link>}
    <p role="status">{msg}</p>
    <form onSubmit={salvarLoja} key={loja?.id ?? "nova"}>
      <input name="nome" placeholder="Nome da loja" defaultValue={loja?.nome} required minLength={2} />
      <input name="descricao" placeholder="Descrição" defaultValue={loja?.descricao} />
      <input name="cidade" placeholder="Cidade" defaultValue={loja?.cidade ?? "Pedro Canário"} required />
      <input name="endereco" placeholder="Endereço para retirada" defaultValue={loja?.endereco} required />
      <select name="cat" defaultValue={loja?.category_id} required>{cats.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
      <label><input name="propria" type="checkbox" defaultChecked={loja?.entrega_propria} /> Usar meu próprio motoboy (a taxa de entrega fica com a loja)</label>
      <label>Logo <input name="logo" {...imagem} /></label>
      <label>Foto de capa <input name="capa" {...imagem} /></label>
      <h2>Horários (vazio = fechado)</h2>
      {dias.map((d, i) => <div className="linha" key={d}><span>{d}</span><input aria-label={`${d} abre`} type="time" name={`a${i}`} defaultValue={loja?.horarios?.[i]?.abre} /><input aria-label={`${d} fecha`} type="time" name={`f${i}`} defaultValue={loja?.horarios?.[i]?.fecha} /></div>)}
      <button disabled={ocupado}>Salvar loja</button>
    </form>
    {loja && <>
      <h2>{edit ? "Editar produto" : "Novo produto"}</h2>
      <form onSubmit={salvarProduto} key={edit?.id ?? "novo"}>
        <input name="nome" placeholder="Nome" defaultValue={edit?.nome} required />
        <input name="descricao" placeholder="Descrição" defaultValue={edit?.descricao} />
        <input name="preco" inputMode="decimal" placeholder="Preço (12,50)" defaultValue={campo(edit?.preco_centavos)} required />
        <input name="promo" inputMode="decimal" placeholder="Preço promocional (opcional)" defaultValue={campo(edit?.promo_centavos)} />
        <label>Foto <input name="foto" {...imagem} /></label>
        <label><input name="disp" type="checkbox" defaultChecked={edit?.disponivel ?? true} /> Disponível</label>
        <button disabled={ocupado}>Salvar produto</button>
        {edit && <button type="button" onClick={() => setEdit(null)}>Cancelar</button>}
      </form>
      {itens.map(p => <article key={p.id}>
        {p.foto_url && <img className="thumb" src={p.foto_url} alt="" />}
        <b>{p.nome}</b> {reais(p.promo_centavos ?? p.preco_centavos)} {!p.disponivel && "(indisponível)"}
        <div className="linha"><button onClick={() => setEdit(p)}>Editar</button><button disabled={ocupado} onClick={() => confirm(`Excluir ${p.nome}?`) && executar(() => supabase!.from("products").delete().eq("id", p.id))}>Excluir</button></div>
      </article>)}
    </>}
  </main>;
}
