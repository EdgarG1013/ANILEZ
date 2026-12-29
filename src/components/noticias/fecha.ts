// ─── Fechas de noticias ──────────────────────────────────────────────────────

/** "hace 5 min", "hace 3 h", "hace 2 d" o la fecha corta si pasó más de una semana */
export function fechaRelativa(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const minutos = Math.floor((Date.now() - d.getTime()) / 60000);
  if (minutos < 60) return minutos <= 1 ? "hace 1 min" : `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `hace ${dias} d`;
  return d.toLocaleDateString("es");
}

/** "28 de diciembre de 2026, 17:54" */
export function fechaLarga(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("es", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
