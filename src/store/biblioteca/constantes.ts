import type { EstadoAnime, EstadoManga, Perfil, Preferencias } from "./tipos";

// ─── Etiquetas de estado por medio ───────────────────────────────────────────

export const ESTADOS_ANIME: { valor: EstadoAnime; etiqueta: string }[] = [
  { valor: "viendo", etiqueta: "Viendo" },
  { valor: "por-ver", etiqueta: "Por ver" },
  { valor: "completado", etiqueta: "Completado" },
  { valor: "pausado", etiqueta: "Pausado" },
  { valor: "descartado", etiqueta: "Descartado" },
];

export const ESTADOS_MANGA: { valor: EstadoManga; etiqueta: string }[] = [
  { valor: "leyendo", etiqueta: "Leyendo" },
  { valor: "por-leer", etiqueta: "Por leer" },
  { valor: "completado", etiqueta: "Completado" },
  { valor: "pausado", etiqueta: "Pausado" },
  { valor: "descartado", etiqueta: "Descartado" },
];

export const PERFIL_INICIAL: Perfil = { nombre: "", avatar: "", correo: "" };

export const PREFERENCIAS_INICIALES: Preferencias = { sfw: true, notifNoticias: true, correoNoticias: "diario" };

export const claveDe = (medio: string, id: number | string) => `${medio}:${id}`;
