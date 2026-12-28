import type { Medio } from "../../api/catalogoService";
import type { ListaEntrada } from "../../api/listaService";
import type { GrupoEntrada, GrupoListaItem } from "../../api/grupoService";
import type { Entrada, Estado, Grupo, ItemListaGrupo } from "./tipos";

/** Convierte una entrada del backend al formato local */
export function deBackendAEntrada(l: ListaEntrada): Entrada {
  const datos = l.datosJson as Record<string, unknown>;
  const images = datos?.images as Record<string, Record<string, string>> | undefined;
  const total = l.medio === "anime"
    ? ((datos?.episodes as number) ?? null)
    : ((datos?.chapters as number) ?? null);

  return {
    listaId: l.id,
    id: Number(l.tenraiId),
    medio: l.medio as Medio,
    titulo: (datos?.title as string) || "",
    img: images?.jpg?.large_image_url || images?.jpg?.image_url || "",
    tipo: (datos?.type as string) || "",
    estado: l.estado as Estado,
    progreso: l.progreso,
    total,
    favorito: l.favorito,
    puntuacion: l.puntuacion,
    notas: l.notas ?? "",
    fechaInicio: l.fechaInicio ?? "",
    fechaFin: l.fechaFin ?? "",
    agregado: l.creadoEn,
    orden: l.orden,
    etiquetas: l.etiquetas,
    urlRespaldo: l.urlRespaldo,
  };
}

/** Convierte un item de lista de grupo del backend al formato local */
export function deBackendAItem(i: GrupoListaItem): ItemListaGrupo {
  return {
    clave: i.clave,
    medio: i.medio as Medio,
    tenraiId: i.tenraiId,
    titulo: i.titulo,
    img: i.img,
    tipo: i.tipo,
    datosCatalogo: i.datosCatalogo,
    esExterno: i.esExterno,
  };
}

/** Convierte un grupo del backend al formato local */
export function deBackendAGrupo(g: GrupoEntrada): Grupo {
  return {
    id: g.id,
    titulo: g.titulo,
    descripcion: g.descripcion,
    portadaUrl: g.portadaUrl,
    etiquetas: g.etiquetas,
    listas: g.listas.map(l => ({
      id: l.id,
      nombre: l.nombre,
      orden: l.orden,
      items: l.items.map(deBackendAItem),
    })),
    creadoEn: g.creadoEn,
  };
}

/** Item mínimo para una clave "medio:id" de la que aún no hay datos */
export function itemVacio(clave: string): ItemListaGrupo {
  const [medio, tenraiId] = clave.split(":");
  return { clave, medio: medio as Medio, tenraiId, titulo: "", img: "", tipo: "", datosCatalogo: {}, esExterno: false };
}
