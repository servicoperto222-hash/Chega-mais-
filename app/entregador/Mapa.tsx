"use client";
import { useEffect, useRef } from "react";

let carga: Promise<any> | null = null;
function leaflet(): Promise<any> {
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  return (carga ??= new Promise((ok, erro) => {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js";
    js.onload = () => ok(w.L); js.onerror = () => { carga = null; erro(new Error("mapa")); };
    document.head.appendChild(js);
  }));
}

type P = [number, number];
export default function Mapa({ eu, alvo, linha }: { eu: P | null; alvo: P | null; linha: P[] }) {
  const el = useRef<HTMLDivElement>(null);
  const estado = useRef<any>({});
  useEffect(() => {
    let vivo = true;
    leaflet().then(L => {
      if (!vivo || !el.current) return;
      const s = estado.current;
      if (!s.mapa) {
        s.mapa = L.map(el.current).setView(eu ?? alvo ?? [-18.3, -40.2], 14);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(s.mapa);
        s.grupo = L.layerGroup().addTo(s.mapa);
      }
      s.grupo.clearLayers();
      if (linha.length) L.polyline(linha, { color: "#f7036c", weight: 5 }).addTo(s.grupo);
      if (alvo) L.circleMarker(alvo, { radius: 10, color: "#14143a", fillColor: "#fff", fillOpacity: 1, weight: 4 }).addTo(s.grupo);
      if (eu) L.circleMarker(eu, { radius: 9, color: "#fff", fillColor: "#f7036c", fillOpacity: 1, weight: 3 }).addTo(s.grupo);
      const pts = [eu, alvo].filter(Boolean) as P[];
      if (pts.length) s.mapa.fitBounds(pts, { padding: [40, 40], maxZoom: 16 });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [eu?.join(), alvo?.join(), linha.length]);
  return <div ref={el} className="mapa" />;
}
