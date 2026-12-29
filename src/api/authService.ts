import api from './axios';
import type { Respuesta } from './respuesta';
import * as sesion from './sesion';

export interface UsuarioAuth {
  id: string;
  nombre: string;
  correo: string;
  avatar: string | null;
  preferencias: PreferenciasApi | null;
}

/** Frecuencia del resumen de noticias por correo */
export type FrecuenciaCorreo = 'nunca' | 'diario' | 'semanal';

export interface PreferenciasApi {
  id: string;
  sfw: boolean;
  /** Ausentes en sesiones guardadas antes de existir las notificaciones */
  notifNoticias?: boolean;
  correoNoticias?: FrecuenciaCorreo;
}

export interface AuthResponse {
  ok: boolean;
  mensaje: string;
  data: {
    usuario: UsuarioAuth;
    token: string;
  };
}

export interface MensajeResponse {
  ok: boolean;
  mensaje: string;
}

// El registro ya no inicia sesión: hay que verificar el correo y luego entrar
export interface RegistroResponse {
  ok: boolean;
  mensaje: string;
  data: {
    usuario: Pick<UsuarioAuth, 'id' | 'nombre' | 'correo'>;
  };
}

export interface PerfilResponse {
  ok: boolean;
  data: {
    id: string;
    nombre: string;
    correo: string;
    avatar: string | null;
    email_verificado_en: string | null;
    creado_en: string;
    hasPassword: boolean;
    preferencias: PreferenciasApi;
  };
}

// ============================================================
// AUTENTICACIÓN
// ============================================================

export const registrar = async (
  nombre: string,
  correo: string,
  password: string,
): Promise<RegistroResponse> => {
  const response = await api.post<RegistroResponse>('/auth/registrar', {
    nombre,
    correo,
    password,
  });
  return response.data;
};

/**
 * `recordar` ("Recuérdame"): si es true la API emite un token de 30 días y se guarda en
 * localStorage; si es false, uno de 1 día en sessionStorage (se borra al cerrar el navegador).
 */
export const iniciarSesion = async (
  correo: string,
  password: string,
  recordar: boolean,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/iniciar-sesion', {
    correo,
    password,
    recordar,
  });
  sesion.guardarSesion(response.data.data.token, response.data.data.usuario, recordar);
  return response.data;
};

export const verificarEmail = async (token: string): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/verificar-email', {
    token,
  });
  return response.data;
};

export const cerrarSesion = async (): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/cerrar-sesion');
  sesion.limpiarSesion();
  return response.data;
};

// ============================================================
// PERFIL
// ============================================================

export const obtenerPerfil = async (): Promise<PerfilResponse> => {
  const response = await api.get<PerfilResponse>('/auth/perfil');
  return response.data;
};

// ============================================================
// ACTUALIZAR PERFIL
// ============================================================

export interface ActualizarPerfilResponse {
  ok: boolean;
  mensaje: string;
  data: {
    id: string;
    nombre: string;
    correo: string;
    avatar: string | null;
  };
}

export const subirAvatar = async (archivo: File): Promise<string> => {
  const formData = new FormData();
  formData.append('archivo', archivo);
  // El Content-Type multipart evita que axios convierta el FormData a JSON;
  // la cola (requestQueue) lo quita para que el navegador ponga el boundary.
  const response = await api.patch<Respuesta<{ avatar: string }>>('/auth/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data.avatar;
};

export const actualizarPreferencias = async (
  cambios: Partial<Pick<PreferenciasApi, 'sfw' | 'notifNoticias' | 'correoNoticias'>>,
): Promise<void> => {
  await api.patch('/auth/preferencias', cambios);
};

export const actualizarPerfil = async (nombre: string): Promise<ActualizarPerfilResponse> => {
  const response = await api.patch<ActualizarPerfilResponse>('/auth/perfil', { nombre });
  return response.data;
};

// ============================================================
// CAMBIO DE CORREO
// ============================================================

export const solicitarCambioCorreo = async (nuevoCorreo: string, password: string): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/solicitar-cambio-correo', {
    nuevoCorreo,
    password,
  });
  return response.data;
};

export interface ConfirmarCambioCorreoResponse {
  ok: boolean;
  mensaje: string;
  data: {
    usuario: {
      id: string;
      nombre: string;
      correo: string;
      avatar: string | null;
    };
    token: string;
  };
}

export const confirmarCambioCorreo = async (token: string): Promise<ConfirmarCambioCorreoResponse> => {
  const response = await api.post<ConfirmarCambioCorreoResponse>('/auth/confirmar-cambio-correo', {
    token,
  });
  // Token nuevo (el correo cambió); se conserva el almacén de la sesión actual
  if (response.data.data) {
    sesion.actualizarToken(response.data.data.token);
    sesion.guardarUsuario({ ...sesion.obtenerUsuarioGuardado<UsuarioAuth>(), ...response.data.data.usuario });
  }
  return response.data;
};

// ============================================================
// CAMBIO DE CONTRASEÑA
// ============================================================

export const cambiarContrasena = async (contrasenaActual: string, nuevaContrasena: string): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse & { data?: { token: string } }>('/auth/cambiar-contrasena', {
    contrasenaActual,
    nuevaContrasena,
  });
  // Cambiar la contraseña invalida todas las sesiones; el backend devuelve un token nuevo para esta
  if (response.data.data?.token) {
    sesion.actualizarToken(response.data.data.token);
  }
  return response.data;
};

export const establecerContrasena = async (password: string): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/establecer-contrasena', {
    password,
  });
  return response.data;
};

// ============================================================
// RECUPERACIÓN DE CONTRASEÑA
// ============================================================

export const olvidarContrasena = async (correo: string): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/olvidar-contrasena', {
    correo,
  });
  return response.data;
};

export const restablecerContrasena = async (
  correo: string,
  token: string,
  password: string,
): Promise<MensajeResponse> => {
  const response = await api.post<MensajeResponse>('/auth/restablecer-contrasena', {
    correo,
    token,
    password,
  });
  return response.data;
};

// ============================================================
// OAUTH
// ============================================================

const backendUrl = import.meta.env.VITE_BACKEND_URL;

export const getOAuthRedirectUrl = (provider: 'google' | 'discord'): string => {
  return `${backendUrl}/auth/${provider}`;
};

// Canjea el código de un solo uso que llega en /auth/callback#codigo=... por la sesión
export const intercambiarCodigoOAuth = async (codigo: string): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/oauth/intercambiar', { codigo });
  // Google/Discord no tienen casilla "Recuérdame": la sesión queda recordada (la API emite 30 días)
  sesion.guardarSesion(response.data.data.token, response.data.data.usuario, true);
  return response.data;
};

// ============================================================
// ELIMINAR CUENTA
// ============================================================

export interface EliminarCuentaResponse {
  ok: boolean;
  mensaje: string;
}

export const eliminarCuenta = async (nombre: string, password?: string): Promise<EliminarCuentaResponse> => {
  const response = await api.delete<EliminarCuentaResponse>('/auth/cuenta', {
    data: password ? { nombre, password } : { nombre },
  });
  return response.data;
};

// ============================================================
// UTILIDADES LOCALES
// ============================================================

// El almacenamiento de la sesión vive en ./sesion.ts (localStorage o sessionStorage según "Recuérdame")
export const obtenerToken = sesion.obtenerToken;
export const obtenerUsuarioLocal = () => sesion.obtenerUsuarioGuardado<UsuarioAuth>();
export const guardarUsuarioLocal = sesion.guardarUsuario;
export const limpiarSesion = sesion.limpiarSesion;
