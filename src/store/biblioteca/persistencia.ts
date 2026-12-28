import type { Medio } from "../../api/catalogoService";
import { PERFIL_INICIAL, PREFERENCIAS_INICIALES } from "./constantes";
import type { Entrada, Guardado } from "./tipos";

// ─── Caché offline en localStorage ───────────────────────────────────────────
// El backend es la fuente de verdad; esto solo permite pintar algo al instante
// mientras llega la sincronización. Se borra al cerrar sesión.

const LLAVE = "ANILEZ:biblioteca:v1";

const vacio = (): Guardado => ({
  entradas: [],
  grupos: [],
  listasPersonales: [],
  perfil: PERFIL_INICIAL,
  preferencias: PREFERENCIAS_INICIALES,
});

export function leerCache(): Guardado {
  try {
    const raw = localStorage.getItem(LLAVE);
    if (!raw) return vacio();
    const p = JSON.parse(raw) as Partial<Guardado>;
    // Completar campos que versiones antiguas de la caché no tenían
    const entradas = (p.entradas ?? []).map(e => {
      const r = e as unknown as Record<string, unknown>;
      return {
        ...e,
        listaId: r.listaId ?? null,
        puntuacion: r.puntuacion ?? 0,
        notas: r.notas ?? "",
        fechaInicio: r.fechaInicio ?? "",
        fechaFin: r.fechaFin ?? "",
        urlRespaldo: r.urlRespaldo ?? null,
      };
    }) as Entrada[];
    return {
      entradas,
      grupos: (p.grupos ?? []).map(g => ({
        ...g,
        portadaUrl: g.portadaUrl ?? null,
        listas: (g.listas ?? []).map(l => ({
          ...l,
          items: Array.isArray(l.items) && l.items.length > 0 && typeof l.items[0] === "string"
            ? (l.items as unknown as string[]).map(k => ({
                clave: k, medio: k.split(":")[0] as Medio, tenraiId: k.split(":")[1],
                titulo: "", img: "", tipo: "", datosCatalogo: {}, esExterno: false,
              }))
            : (l.items ?? []),
        })),
        creadoEn: g.creadoEn ?? new Date().toISOString(),
      })),
      listasPersonales: Array.isArray(p.listasPersonales) ? p.listasPersonales : [],
      perfil: { ...PERFIL_INICIAL, ...(p.perfil ?? {}) },
      preferencias: { ...PREFERENCIAS_INICIALES, ...(p.preferencias ?? {}) },
    };
  } catch {
    return vacio();
  }
}

export function guardarCache(datos: Guardado): void {
  try {
    localStorage.setItem(LLAVE, JSON.stringify(datos));
  } catch {
    // Sin espacio o almacenamiento bloqueado: la caché es opcional
  }
}

export function borrarCache(): void {
  try {
    localStorage.removeItem(LLAVE);
  } catch {
    // Ignorar
  }
}
