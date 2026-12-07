import Link from "next/link";

export default function Cliente() {
  return <main className="auth">
    <h1>Área do cliente</h1>
    <Link href="/entrar?ir=/cliente">Criar conta ou entrar</Link>
    <Link href="/#lojas">Fazer um pedido</Link>
    <Link href="/pedidos">Meus pedidos</Link>
    <Link href="/">Início</Link>
  </main>;
}
