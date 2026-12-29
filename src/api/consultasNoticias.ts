import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  obtenerEtiquetasNoticias,
  obtenerNoticia,
  obtenerNoticiasBiblioteca,
  obtenerNoticiasPagina,
  type FiltrosNoticias,
} from "./noticiasService";
import {
  marcarNotificacionLeida,
  marcarTodasLeidas,
  obtenerNotificaciones,
  type ListaNotificaciones,
} from "./notificacionesService";

// ─── Consultas de noticias y notificaciones (TanStack Query) ─────────────────

const MINUTO = 60_000;

export type FuenteNoticias = "todas" | "biblioteca";

export const clavesNoticias = {
  lista: (fuente: FuenteNoticias, f: FiltrosNoticias) => ["noticias", fuente, f] as const,
  detalle: (id: number) => ["noticias", "detalle", id] as const,
  etiquetas: ["noticias", "etiquetas"] as const,
  notificaciones: ["notificaciones"] as const,
};

/** Listado paginado con "Cargar más": todas las noticias o solo las de mi biblioteca */
export const useNoticias = (fuente: FuenteNoticias, filtros: FiltrosNoticias) =>
  useInfiniteQuery({
    queryKey: clavesNoticias.lista(fuente, fuente === "biblioteca" ? {} : filtros),
    queryFn: ({ pageParam }) =>
      fuente === "biblioteca" ? obtenerNoticiasBiblioteca(pageParam) : obtenerNoticiasPagina(pageParam, filtros),
    initialPageParam: 1,
    getNextPageParam: ultima => (ultima.hayMas ? ultima.pagina + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 5 * MINUTO,
  });

export const useNoticia = (id: number) =>
  useQuery({
    queryKey: clavesNoticias.detalle(id),
    queryFn: () => obtenerNoticia(id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 60 * MINUTO,
  });

export const useEtiquetasNoticias = () =>
  useQuery({ queryKey: clavesNoticias.etiquetas, queryFn: obtenerEtiquetasNoticias, staleTime: 24 * 60 * MINUTO });

/** Se refresca cada 5 minutos y al volver a la pestaña (las crea una tarea cada hora) */
export const useNotificaciones = (habilitada: boolean) =>
  useQuery({
    queryKey: clavesNoticias.notificaciones,
    queryFn: obtenerNotificaciones,
    enabled: habilitada,
    staleTime: MINUTO,
    refetchInterval: 5 * MINUTO,
    refetchOnWindowFocus: true,
  });

/** Marca una o todas como leídas al instante y lo confirma con la API (deshace si falla) */
export function useMarcarLeidas() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (id: string | "todas") => (id === "todas" ? marcarTodasLeidas() : marcarNotificacionLeida(id)),
    onMutate: async id => {
      await cliente.cancelQueries({ queryKey: clavesNoticias.notificaciones });
      const anterior = cliente.getQueryData<ListaNotificaciones>(clavesNoticias.notificaciones);
      if (anterior) {
        const items = anterior.items.map(n => (id === "todas" || n.id === id ? { ...n, leida: true } : n));
        const marcadas = anterior.items.filter(n => !n.leida && (id === "todas" || n.id === id)).length;
        cliente.setQueryData<ListaNotificaciones>(clavesNoticias.notificaciones, {
          items,
          noLeidas: id === "todas" ? 0 : Math.max(0, anterior.noLeidas - marcadas),
        });
      }
      return { anterior };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.anterior) cliente.setQueryData(clavesNoticias.notificaciones, ctx.anterior);
    },
    onSettled: () => cliente.invalidateQueries({ queryKey: clavesNoticias.notificaciones }),
  });
}
