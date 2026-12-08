"use client";
import { useEffect, useRef, useState } from "react";

export default function Alerta({ ids }: { ids: number[] }) {
  const som = useRef<AudioContext | null>(null);
  const vistos = useRef<number[]>([]);
  const [ligado, setLigado] = useState(false);
  function tocar() {
    const c = som.current;
    if (!c) return;
    c.resume();
    [0, 0.4, 0.8].forEach(t => {
      const o = c.createOscillator();
      o.frequency.value = 950;
      o.connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.25);
    });
    navigator.vibrate?.([300, 150, 300]);
  }
  useEffect(() => {
    if (ids.some(i => !vistos.current.includes(i))) tocar();
    vistos.current = ids;
  }, [ids.join()]);
  return <button onClick={() => {
    som.current ??= new AudioContext();
    setLigado(true);
    tocar();
    navigator.wakeLock?.request("screen").catch(() => {});
  }}>{ligado ? "Alerta ligado (tocar para testar)" : "Ligar alerta sonoro"}</button>;
}
