import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import * as authService from '../api/authService';
import type { UsuarioAuth } from '../api/authService';

interface AuthCtx {
  usuario: UsuarioAuth | null;
  autenticado: boolean;
  cargando: boolean;

  login: (correo: string, password: string, recordar: boolean) => Promise<void>;
  register: (nombre: string, correo: string, password: string) => Promise<authService.RegistroResponse>;
  logout: () => Promise<void>;
  cargarPerfil: () => Promise<void>;
  actualizarUsuario: (p: Partial<UsuarioAuth>) => void;

  // Aliases para compatibilidad con componentes existentes
  iniciarSesion: (u: UsuarioAuth) => void;
  cerrarSesion: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

function bustUrl(url: string | null): string | null {
  if (!url) return url;
  if (url.includes('supabase') || url.includes('/avatars/')) {
    const base = url.split('?')[0];
    return `${base}?t=${Date.now()}`;
  }
  return url;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioAuth | null>(() =>
    authService.obtenerUsuarioLocal(),
  );
  const [cargando, setCargando] = useState(true);

  // Cargar perfil al montar si hay token
  const cargarPerfil = useCallback(async () => {
    try {
      const res = await authService.obtenerPerfil();
      const u: UsuarioAuth = {
        id: res.data.id,
        nombre: res.data.nombre,
        correo: res.data.correo,
        avatar: bustUrl(res.data.avatar),
        preferencias: res.data.preferencias ?? null,
      };
      setUsuario(u);
      authService.guardarUsuarioLocal(u);
    } catch {
      // Token inválido o expirado
      setUsuario(null);
      authService.limpiarSesion();
    }
  }, []);

  useEffect(() => {
    const token = authService.obtenerToken();
    if (token) {
      cargarPerfil().finally(() => setCargando(false));
    } else {
      setCargando(false);
    }
  }, [cargarPerfil]);

  const login = async (correo: string, password: string, recordar: boolean) => {
    const res = await authService.iniciarSesion(correo, password, recordar);
    setUsuario({ ...res.data.usuario, avatar: bustUrl(res.data.usuario.avatar) });
  };

  // El registro no abre sesión: el usuario debe verificar su correo e iniciar sesión
  const register = (nombre: string, correo: string, password: string) =>
    authService.registrar(nombre, correo, password);

  const logout = async () => {
    try {
      await authService.cerrarSesion();
    } finally {
      setUsuario(null);
      authService.limpiarSesion();
    }
  };

  const actualizarUsuario = (p: Partial<UsuarioAuth>) => {
    setUsuario(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...p };
      authService.guardarUsuarioLocal(updated);
      return updated;
    });
  };

  // Aliases para compatibilidad
  const iniciarSesionDirecto = (u: UsuarioAuth) => setUsuario(u);
  const cerrarSesionDirecto = () => {
    setUsuario(null);
    authService.limpiarSesion();
  };

  const valor: AuthCtx = {
    usuario,
    autenticado: usuario != null,
    cargando,
    login,
    register,
    logout,
    cargarPerfil,
    actualizarUsuario,
    iniciarSesion: iniciarSesionDirecto,
    cerrarSesion: cerrarSesionDirecto,
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
