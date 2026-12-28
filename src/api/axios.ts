import axios, { type AxiosAdapter } from 'axios';
import { encolar } from './requestQueue';

const backendUrl = import.meta.env.VITE_BACKEND_URL;

const api = axios.create({
  baseURL: backendUrl,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  adapter: encolar as AxiosAdapter,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Sesión expirada ─────────────────────────────────────────────────────────
// Si una petición que llevaba token recibe 401, el token ya no sirve (expiró o se
// invalidó al cambiar la contraseña en otro dispositivo). Se limpia la sesión y, si el
// usuario está en el panel, se le manda al login en vez de dejarlo con todo fallando.
// Las peticiones sin token (login con credenciales malas, etc.) no entran aquí.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const llevabaToken = Boolean(error?.config?.headers?.Authorization);

    if (status === 401 && llevabaToken) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      if (window.location.pathname.startsWith('/panel')) {
        window.location.replace('/iniciar-sesion?sesion=expirada');
      }
    }
    return Promise.reject(error);
  },
);

export default api;
