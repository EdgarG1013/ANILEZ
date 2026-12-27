import type { Medio } from "../../api/catalogoService";

// ─── Tipos del archivo exportado ────────────────────────────────────────────

export interface EntradaExport {
  id: number;
  medio: Medio;
  titulo: string;
  img: string;
  tipo: string;
  estado: string;
  progreso: number;
  total: number | null;
  favorito: boolean;
  puntuacion: number;
  notas: string;
  fechaInicio: string;
  fechaFin: string;
  agregado: string;
  orden: number;
  etiquetas: string[];
}

export interface ItemListaExport {
  medio: Medio;
  tenraiId: string;
  titulo: string;
  img: string;
  tipo: string;
  esExterno: boolean;
  datosCatalogo: Record<string, unknown>;
}

export interface ListaExport {
  nombre: string;
  orden: number;
  items: ItemListaExport[];
}

export interface GrupoExport {
  titulo: string;
  descripcion: string;
  portadaUrl: string | null;
  etiquetas: string[];
  listas: ListaExport[];
  creadoEn: string;
}

export interface ArchivoExport {
  version: number;
  exportadoEn: string;
  entradas: EntradaExport[];
  grupos: GrupoExport[];
}

export interface ImportResultado {
  entradasImportadas: number;
  entradasConErrores: number;
  gruposImportados: number;
  errores: { item: string; error: string }[];
}

export type ImportEstado = "idle" | "procesando" | "completado" | "cancelado";
