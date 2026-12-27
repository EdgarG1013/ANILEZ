import type { Entrada, Grupo } from "../biblioteca";
import type { ArchivoExport, EntradaExport, GrupoExport } from "./tipos";

// ─── Exportación ────────────────────────────────────────────────────────────

function stripUUIDs(entradas: Entrada[], grupos: Grupo[]): ArchivoExport {
  const entradasLimpias: EntradaExport[] = entradas.map(e => ({
    id: e.id,
    medio: e.medio,
    titulo: e.titulo,
    img: e.img,
    tipo: e.tipo,
    estado: e.estado,
    progreso: e.progreso,
    total: e.total,
    favorito: e.favorito,
    puntuacion: e.puntuacion,
    notas: e.notas,
    fechaInicio: e.fechaInicio,
    fechaFin: e.fechaFin,
    agregado: e.agregado,
    orden: e.orden,
    etiquetas: [...e.etiquetas],
  }));

  const gruposLimpios: GrupoExport[] = grupos.map(g => ({
    titulo: g.titulo,
    descripcion: g.descripcion,
    portadaUrl: g.portadaUrl,
    etiquetas: [...g.etiquetas],
    listas: g.listas.map(l => ({
      nombre: l.nombre,
      orden: l.orden,
      items: l.items.map(it => ({
        medio: it.medio,
        tenraiId: it.tenraiId,
        titulo: it.titulo,
        img: it.img,
        tipo: it.tipo,
        esExterno: it.esExterno,
        datosCatalogo: { ...it.datosCatalogo },
      })),
    })),
    creadoEn: g.creadoEn,
  }));

  return {
    version: 1,
    exportadoEn: new Date().toISOString(),
    entradas: entradasLimpias,
    grupos: gruposLimpios,
  };
}

function descargar(contenido: string, nombre: string, mime: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportarJSON(entradas: Entrada[], grupos: Grupo[]): void {
  const data = stripUUIDs(entradas, grupos);
  const fecha = new Date().toISOString().slice(0, 10);
  descargar(JSON.stringify(data, null, 2), `ANILEZ-biblioteca-${fecha}.json`, "application/json");
}

export function exportarTXT(entradas: Entrada[], grupos: Grupo[]): void {
  const animeCount = entradas.filter(e => e.medio === "anime").length;
  const mangaCount = entradas.filter(e => e.medio === "manga").length;
  const data = stripUUIDs(entradas, grupos);
  const jsonBloque = JSON.stringify(data, null, 2);

  const lineas = [
    "═══════════════════════════════════════════════════",
    "  ANILEZ — Respaldo de biblioteca",
    `  Exportado: ${new Date().toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric" })}`,
    "═══════════════════════════════════════════════════",
    "",
    `  Anime: ${animeCount}  |  Manga: ${mangaCount}  |  Grupos: ${grupos.length}`,
    "",
    "─── Resumen de títulos ───",
    "",
    ...entradas.filter(e => e.medio === "anime").map(e =>
      `  [anime] ${e.titulo} — ${e.estado} — ${e.progreso}/${e.total ?? "?"}`
    ),
    "",
    ...entradas.filter(e => e.medio === "manga").map(e =>
      `  [manga] ${e.titulo} — ${e.estado} — ${e.progreso}/${e.total ?? "?"}`
    ),
    "",
    ...grupos.map(g => [
      `  Grupo: ${g.titulo}${g.etiquetas.length ? ` (${g.etiquetas.join(", ")})` : ""}`,
      ...g.listas.map(l => `    • ${l.nombre} [${l.items.length} títulos]`),
    ].join("\n")),
    "",
    "═══════════════════════════════════════════════════",
    "  Los datos completos para importar se encuentran",
    "  en el bloque JSON debajo de esta línea.",
    "  NO edites la sección JSON a menos que sepas",
    "  lo que estás haciendo.",
    "═══════════════════════════════════════════════════",
    "",
    "---JSON_DATA_START---",
    jsonBloque,
    "---JSON_DATA_END---",
  ];
  const fecha = new Date().toISOString().slice(0, 10);
  descargar(lineas.join("\n"), `ANILEZ-biblioteca-${fecha}.txt`, "text/plain");
}
