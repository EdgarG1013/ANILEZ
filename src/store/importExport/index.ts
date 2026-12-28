// ─── Importación y exportación de la biblioteca ──────────────────────────────
// tipos.ts       → formato del archivo exportado
// exportar.ts    → descarga en JSON o TXT
// parsear.ts     → lectura y validación del archivo subido
// catalogo.ts    → consultas al catálogo con reintentos (para completar datos al importar)
// ImportManager  → cola de importación con progreso, cancelación y sincronización con el backend

export { exportarJSON, exportarTXT } from "./exportar";
export { parsearArchivo } from "./parsear";
export { ImportManager } from "./ImportManager";
export type * from "./tipos";
