import type { Medio } from "../../api/catalogoService";
import type { ArchivoExport, EntradaExport } from "./tipos";

// ─── Parseo de archivo importado ────────────────────────────────────────────

export async function parsearArchivo(file: File): Promise<ArchivoExport> {
  const texto = await file.text();

  if (file.name.endsWith(".json")) {
    const raw = JSON.parse(texto) as Record<string, unknown>;

    if (!raw.version || !Array.isArray(raw.entradas)) {
      throw new Error("Formato JSON no reconocido. Asegúrate de exportar desde ANILEZ.");
    }

    return raw as unknown as ArchivoExport;
  }

  // TXT: intentar extraer bloque JSON embebido (nuevo formato)
  const jsonInicio = texto.indexOf("---JSON_DATA_START---");
  const jsonFin = texto.indexOf("---JSON_DATA_END---");

  if (jsonInicio !== -1 && jsonFin !== -1) {
    const jsonBloque = texto.slice(jsonInicio + "---JSON_DATA_START---".length, jsonFin).trim();
    try {
      const raw = JSON.parse(jsonBloque) as Record<string, unknown>;
      if (raw.version && Array.isArray(raw.entradas)) {
        return raw as unknown as ArchivoExport;
      }
    } catch {
      throw new Error("El bloque JSON dentro del archivo TXT está corrupto.");
    }
  }

  // TXT legacy: formato antiguo sin JSON embebido
  const entradas: EntradaExport[] = [];
  const lineas = texto.split("\n");
  let orden = 0;

  for (const linea of lineas) {
    const m = linea.match(/^\s*\[(anime|manga)\]\s*(.+?)\s*—\s*([\w-]+)/i);
    if (!m) continue;
    entradas.push({
      id: 0,
      medio: m[1].toLowerCase() as Medio,
      titulo: m[2].trim(),
      img: "",
      tipo: m[1].toLowerCase() === "anime" ? "TV" : "Manga",
      estado: m[3].toLowerCase(),
      progreso: 0,
      total: null,
      favorito: false,
      puntuacion: 0,
      notas: "",
      fechaInicio: "",
      fechaFin: "",
      agregado: new Date().toISOString(),
      orden: orden++,
      etiquetas: [],
    });
  }

  return { version: 1, exportadoEn: new Date().toISOString(), entradas, grupos: [] };
}
