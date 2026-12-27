// ─── Formato de respuesta de la API ──────────────────────────────────────────
// Toda respuesta exitosa llega como { ok: true, mensaje?, data? } y todo error como
// { ok: false, statusCode, mensaje, errores? } (ver errores.ts). Los servicios leen
// siempre `res.data.data` y devuelven solo el contenido útil al resto de la app.

export interface Respuesta<T> {
  ok: true;
  mensaje?: string;
  data: T;
}
