import type { Medio } from "../../api/catalogoService";
import api from "../../api/axios";
import type { Respuesta } from "../../api/respuesta";

export const DELAY_ENTRE_ITEMS = 600;
const MAX_RETRIES = 2;
const TIMEOUT = 15000;

// ─── Helpers de API ─────────────────────────────────────────────────────────

export function esperar(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

export async function fetchCatalogo(medio: Medio, id: number): Promise<Record<string, unknown> | null> {
  for (let intento = 0; intento <= MAX_RETRIES; intento++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT);
      const res = await api.get<Respuesta<Record<string, unknown>>>(`/catalogo/${medio}/${id}`, { signal: controller.signal });
      clearTimeout(timer);
      return res.data.data;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 429 && intento < MAX_RETRIES) {
        const retryAfter = (err as { response?: { headers?: Record<string, string> } })?.response?.headers?.["retry-after"];
        const delay = retryAfter ? Number(retryAfter) * 1000 : 5000;
        await esperar(delay);
        continue;
      }
      return null;
    }
  }
  return null;
}

/** Buscar título por nombre en el catálogo (para TXT que no tienen ID) */
export async function buscarPorTitulo(medio: Medio, titulo: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await api.get<Respuesta<{ items?: Record<string, unknown>[] }>>(`/catalogo/${medio}`, {
      params: { q: titulo, pagina: 1 },
    });
    const items = res.data.data?.items;
    if (items && items.length > 0) {
      return items[0];
    }
  } catch {
    // silenciar
  }
  return null;
}
