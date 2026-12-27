// ─── Lectura de mensajes de error de la API ──────────────────────────────────
// NestJS responde los errores como { statusCode, message, error }, donde `message`
// puede ser un string o un array (errores de validación). Algunas respuestas propias
// usan `mensaje`. Antes los formularios solo leían `mensaje` y siempre mostraban el
// texto genérico (p. ej. "Credenciales incorrectas" aunque el problema fuera el correo sin verificar).

type ErrorApi = {
  response?: {
    data?: {
      mensaje?: string;
      message?: string | string[];
    };
  };
};

export function extraerMensajeError(err: unknown, fallback: string): string {
  const data = (err as ErrorApi)?.response?.data;
  if (!data) return fallback;
  if (data.mensaje) return data.mensaje;
  if (data.message) {
    const msg = Array.isArray(data.message) ? data.message.join('. ') : data.message;
    return msg || fallback;
  }
  return fallback;
}
