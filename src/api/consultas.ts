import { QueryClient, keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  buscarCatalogo,
  obtenerDetalleAnime,
  obtenerDetalleManga,
  obtenerEnTemporada,
  obtenerHero,
  obtenerProximos,
  obtenerTopAnime,
  obtenerTopManga,
  type CatalogoFiltros,
} from "./catalogoService";

// ─── Consultas del catálogo con TanStack Query ───────────────────────────────
// Lo que aporta frente al useEffect + useState que había en cada componente:
//   - caché compartida: volver a una página o a la portada no repite peticiones;
//   - deduplicación: dos componentes que piden lo mismo generan una sola petición
//     (importante para no gastar el límite de Tenrai);
//   - reintento, estados de carga/error y cancelación sin código manual.
// La biblioteca del usuario (listas y grupos) sigue en BibliotecaProvider, con sus
// actualizaciones optimistas.

const MINUTO = 60_000;

export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      // El catálogo cambia poco: 5 min "fresco" y 30 min en memoria
      staleTime: 5 * MINUTO,
      gcTime: 30 * MINUTO,
      // La cola de peticiones ya reintenta los 429; aquí solo un reintento extra
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const claves = {
  hero: ["catalogo", "hero"] as const,
  temporada: ["catalogo", "temporada"] as const,
  topAnime: ["catalogo", "top-anime"] as const,
  topManga: ["catalogo", "top-manga"] as const,
  proximos: ["catalogo", "proximos"] as const,
  detalleAnime: (id: number) => ["catalogo", "anime", id] as const,
  detalleManga: (id: number) => ["catalogo", "manga", id] as const,
  busqueda: (f: CatalogoFiltros) => ["catalogo", "busqueda", f] as const,
};

// Portada: estos endpoints tienen 8 h de caché en la CDN, así que se consideran frescos 1 h
const PORTADA = { staleTime: 60 * MINUTO };

export const useHero = () => useQuery({ queryKey: claves.hero, queryFn: obtenerHero, ...PORTADA });
export const useEnTemporada = () => useQuery({ queryKey: claves.temporada, queryFn: obtenerEnTemporada, ...PORTADA });
export const useTopAnime = () => useQuery({ queryKey: claves.topAnime, queryFn: obtenerTopAnime, ...PORTADA });
export const useTopManga = () => useQuery({ queryKey: claves.topManga, queryFn: obtenerTopManga, ...PORTADA });
export const useProximos = () => useQuery({ queryKey: claves.proximos, queryFn: obtenerProximos, ...PORTADA });

const idValido = (id: number) => Number.isFinite(id) && id > 0;

export const useDetalleAnime = (id: number) =>
  useQuery({ queryKey: claves.detalleAnime(id), queryFn: () => obtenerDetalleAnime(id), enabled: idValido(id) });

export const useDetalleManga = (id: number) =>
  useQuery({ queryKey: claves.detalleManga(id), queryFn: () => obtenerDetalleManga(id), enabled: idValido(id) });

/**
 * Búsqueda paginada del catálogo. Mientras llega la página nueva se sigue mostrando la
 * anterior (keepPreviousData), así la cuadrícula no parpadea al cambiar de página o filtro.
 */
export const useBusquedaCatalogo = (filtros: CatalogoFiltros, habilitada = true) =>
  useQuery({
    queryKey: claves.busqueda(filtros),
    queryFn: () => buscarCatalogo(filtros),
    enabled: habilitada,
    placeholderData: keepPreviousData,
  });

/** Devuelve `valor` solo cuando deja de cambiar durante `ms` (para búsquedas mientras se escribe) */
export function useValorDiferido<T>(valor: T, ms = 400): T {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return diferido;
}
