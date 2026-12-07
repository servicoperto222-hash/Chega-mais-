import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chega Mais Delivery",
  description: "Seu pedido, mais perto de você!",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}