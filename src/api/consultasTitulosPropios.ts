import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  actualizarTituloPropio,
  crearTituloPropio,
  eliminarTituloPropio,
  obtenerTituloPropio,
  obtenerTitulosPropios,
  type CambiosTituloPropio,
  type GuardarTituloPropio,
  type TituloPropio,
  type TituloPropioResumen,
} from "./titulosPropiosService";

// ─── Consultas de títulos propios (TanStack Query) ───────────────────────────

export const clavesPropios = {
  lista: ["titulos-propios"] as const,
  detalle: (id: string) => ["titulos-propios", "detalle", id] as const,
};

export const useTitulosPropios = () =>
  useQuery({ queryKey: clavesPropios.lista, queryFn: obtenerTitulosPropios, staleTime: 60_000 });

export const useTituloPropio = (id: string | undefined) =>
  useQuery({
    queryKey: clavesPropios.detalle(id ?? ""),
    queryFn: () => obtenerTituloPropio(id as string),
    enabled: Boolean(id),
    staleTime: 60_000,
  });

/** Crea (sin id) o reemplaza la ficha (con id) */
export function useGuardarTituloPropio() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id?: string; datos: GuardarTituloPropio }) =>
      id ? actualizarTituloPropio(id, datos) : crearTituloPropio(datos),
    onSuccess: titulo => {
      cliente.setQueryData(clavesPropios.detalle(titulo.id), titulo);
      cliente.invalidateQueries({ queryKey: clavesPropios.lista, exact: true });
    },
  });
}

/** Cambios de seguimiento desde el detalle: se ven al instante y se deshacen si fallan */
export function useSeguimientoPropio(id: string) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (cambios: Omit<CambiosTituloPropio, "datos" | "medio">) => actualizarTituloPropio(id, cambios),
    onMutate: async cambios => {
      await cliente.cancelQueries({ queryKey: clavesPropios.detalle(id) });
      const anterior = cliente.getQueryData<TituloPropio>(clavesPropios.detalle(id));
      if (anterior) cliente.setQueryData<TituloPropio>(clavesPropios.detalle(id), { ...anterior, ...cambios });
      return { anterior };
    },
    onError: (_e, _c, ctx) => {
      if (ctx?.anterior) cliente.setQueryData(clavesPropios.detalle(id), ctx.anterior);
    },
    onSuccess: titulo => {
      cliente.setQueryData(clavesPropios.detalle(id), titulo);
      cliente.setQueryData<TituloPropioResumen[]>(clavesPropios.lista, lista =>
        lista?.map(t =>
          t.id === id
            ? { ...t, estado: titulo.estado, progreso: titulo.progreso, puntuacion: titulo.puntuacion, favorito: titulo.favorito }
            : t,
        ),
      );
    },
  });
}

export function useEliminarTituloPropio() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => eliminarTituloPropio(id),
    onSuccess: (_r, id) => {
      cliente.setQueryData<TituloPropioResumen[]>(clavesPropios.lista, lista => lista?.filter(t => t.id !== id));
      cliente.removeQueries({ queryKey: clavesPropios.detalle(id) });
    },
  });
}
