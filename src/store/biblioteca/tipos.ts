import type { CatalogoItem, Medio } from "../../api/catalogoService";
import type { FrecuenciaCorreo } from "../../api/authService";

export type EstadoAnime = "viendo" | "por-ver" | "completado" | "pausado" | "descartado";
export type EstadoManga = "leyendo" | "por-leer" | "completado" | "pausado" | "descartado";
export type Estado = EstadoAnime | EstadoManga;

export interface Entrada {
  listaId: string | null;
  id: number;
  medio: Medio;
  titulo: string;
  img: string;
  tipo: string;
  estado: Estado;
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
  urlRespaldo: string | null;
}

export interface ItemListaGrupo {
  clave: string;
  medio: Medio;
  tenraiId: string;
  titulo: string;
  img: string;
  tipo: string;
  datosCatalogo: Record<string, unknown>;
  esExterno: boolean;
}

export interface ListaPersonalizada {
  id: string;
  nombre: string;
  items: ItemListaGrupo[];
  orden: number;
}

export interface Grupo {
  id: string;
  titulo: string;
  descripcion: string;
  portadaUrl: string | null;
  etiquetas: string[];
  listas: ListaPersonalizada[];
  creadoEn: string;
}

/** Lista personalizada de la sección propia del panel (distinta de las listas dentro de un grupo) */
export interface ItemListaPersonal {
  /** listaId de la Entrada de la biblioteca */
  entradaId: string;
  orden: number;
  agregadoEn: string;
}

export interface ListaPersonal {
  id: string;
  nombre: string;
  descripcion: string;
  creadoEn: string;
  items: ItemListaPersonal[];
}

export interface Perfil {
  nombre: string;
  avatar: string;
  correo: string;
}

export interface Preferencias {
  sfw: boolean;
  /** Notificaciones en la app de noticias de los títulos de la biblioteca */
  notifNoticias: boolean;
  /** Resumen de esas noticias por correo */
  correoNoticias: FrecuenciaCorreo;
}

export interface Guardado {
  entradas: Entrada[];
  grupos: Grupo[];
  listasPersonales: ListaPersonal[];
  perfil: Perfil;
  preferencias: Preferencias;
}

export interface BibliotecaCtx {
  entradas: Entrada[];
  grupos: Grupo[];
  perfil: Perfil;
  clave: (medio: Medio, id: number) => string;
  enBiblioteca: (medio: Medio, id: number) => Entrada | undefined;
  /** Agrega a la biblioteca (opcionalmente ya calificado); devuelve la entrada creada (con listaId) o null si falló */
  agregar: (item: CatalogoItem, medio: Medio, estado?: Estado, puntuacion?: number) => Promise<Entrada | null>;
  quitar: (medio: Medio, id: number) => Promise<void>;
  actualizar: (medio: Medio, id: number, cambios: Partial<Entrada>) => Promise<void>;
  reordenar: (medio: Medio, estado: Estado | "todos", clavesOrdenadas: string[]) => void;
  crearGrupo: (g: Omit<Grupo, "id" | "creadoEn" | "listas">) => Promise<string | null>;
  actualizarGrupo: (id: string, cambios: Partial<Grupo>) => Promise<void>;
  eliminarGrupo: (id: string) => Promise<void>;
  subirPortadaGrupo: (id: string, archivo: File) => Promise<string | null>;
  crearListaGrupo: (grupoId: string, nombre: string) => Promise<string | null>;
  actualizarListaGrupo: (listaId: string, data: { nombre?: string; orden?: number }) => Promise<void>;
  eliminarListaGrupo: (listaId: string) => Promise<void>;
  agregarItemGrupo: (listaId: string, medio: Medio, tenraiId: string, datosCatalogo?: Record<string, unknown>) => Promise<void>;
  eliminarItemGrupo: (listaId: string, medio: Medio, tenraiId: string) => Promise<void>;
  reordenarItemsGrupo: (listaId: string, items: { medio: Medio; tenraiId: string }[]) => Promise<void>;
  listasPersonales: ListaPersonal[];
  crearListaPersonal: (nombre: string, descripcion?: string) => Promise<ListaPersonal>;
  actualizarListaPersonal: (id: string, cambios: { nombre?: string; descripcion?: string }) => Promise<ListaPersonal>;
  eliminarListaPersonal: (id: string) => Promise<void>;
  agregarAListaPersonal: (id: string, entradaId: string) => Promise<void>;
  quitarDeListaPersonal: (id: string, entradaId: string) => Promise<void>;
  reordenarListaPersonal: (id: string, entradaIds: string[]) => void;
  setPerfil: (p: Partial<Perfil>) => void;
  /** Recarga listas y grupos desde el backend (se llama sola al iniciar sesión) */
  sincronizarConBackend: () => Promise<void>;
  reemplazarTodo: (datos: { entradas?: Entrada[]; grupos?: Grupo[] }) => void;
  preferencias: Preferencias;
  setPreferencias: (p: Partial<Preferencias>) => void;
}
