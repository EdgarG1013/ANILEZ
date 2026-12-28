import type { UsuarioAuth } from './authService';

// ─── Almacenamiento de la sesión ─────────────────────────────────────────────
// "Recuérdame" decide dónde vive el token:
//   - marcado    → localStorage: sobrevive a cerrar el navegador (token de 30 días)
//   - sin marcar → sessionStorage: se borra al cerrar la pestaña o el navegador (token de 1 día)
// Todo el código lee y escribe la sesión a través de este módulo; nadie más toca
// localStorage/sessionStorage para el token.

const TOKEN = 'token';
const USUARIO = 'usuario';

function almacenes(): Storage[] {
  try {
    return [localStorage, sessionStorage];
  } catch {
    return []; // almacenamiento bloqueado (modo privado estricto)
  }
}

/** El almacén donde está la sesión actual (o null si no hay sesión) */
function almacenActual(): Storage | null {
  return almacenes().find(a => a.getItem(TOKEN) !== null) ?? null;
}

/** Guarda una sesión nueva en el almacén que corresponde a "Recuérdame" */
export function guardarSesion(token: string, usuario: UsuarioAuth | Omit<UsuarioAuth, 'preferencias'>, recordar: boolean): void {
  limpiarSesion();
  const destino = recordar ? localStorage : sessionStorage;
  destino.setItem(TOKEN, token);
  destino.setItem(USUARIO, JSON.stringify(usuario));
}

/** Reemplaza el token conservando el almacén actual (p. ej. tras cambiar la contraseña) */
export function actualizarToken(token: string): void {
  (almacenActual() ?? localStorage).setItem(TOKEN, token);
}

export function obtenerToken(): string | null {
  return almacenActual()?.getItem(TOKEN) ?? null;
}

/** Guarda los datos del usuario junto al token, en el mismo almacén */
export function guardarUsuario(usuario: unknown): void {
  const destino = almacenActual();
  if (destino) destino.setItem(USUARIO, JSON.stringify(usuario));
}

export function obtenerUsuarioGuardado<T>(): T | null {
  const raw = almacenActual()?.getItem(USUARIO);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function limpiarSesion(): void {
  for (const a of almacenes()) {
    a.removeItem(TOKEN);
    a.removeItem(USUARIO);
  }
}
