"use client";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

export const lerFavoritos = (): string[] => { try { return JSON.parse(localStorage.getItem("favoritos") ?? "[]"); } catch { return []; } };

export default function Fav({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(lerFavoritos().includes(id)), [id]);
  return <button className="c-fav" aria-label="Favoritar" aria-pressed={on} onClick={() => {
    const resto = lerFavoritos().filter(x => x !== id);
    try { localStorage.setItem("favoritos", JSON.stringify(on ? resto : [...resto, id])); } catch {}
    setOn(!on);
  }}><Heart size={20} fill={on ? "currentColor" : "none"} /></button>;
}
