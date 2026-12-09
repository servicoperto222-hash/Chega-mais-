export function aberto(h: any): boolean | null {
  if (!h || !Object.keys(h).length) return null;
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const v = (t: string) => p.find(x => x.type === t)!.value;
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(v("weekday"));
  const t = `${v("hour") === "24" ? "00" : v("hour")}:${v("minute")}`;
  const hoje = h[dia], ontem = h[(dia + 6) % 7];
  if (hoje && (hoje.abre <= hoje.fecha ? t >= hoje.abre && t < hoje.fecha : t >= hoje.abre)) return true;
  return !!(ontem && ontem.fecha < ontem.abre && t < ontem.fecha);
}
