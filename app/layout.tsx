import "./globals.css";
import "./novo.css";
import "./chega.css";
import type { Metadata } from "next";
import Barra from "./Barra";

export const metadata: Metadata = { title: "Chega+ Delivery", description: "Seu pedido, mais perto de você!" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}<Barra /></body></html>;
}
