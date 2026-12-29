import { useState } from "react";
import { Check, Loader2, Plus, Search, X } from "lucide-react";
import type { Medio } from "../../api/catalogoService";
import type { TarjetaEnlazada } from "../../api/titulosPropiosService";
import { useBusquedaCatalogo, useValorDiferido } from "../../api/consultas";
import { useBiblioteca } from "../../store/biblioteca";
import { claseEntrada } from "./estilos";

// ─── Enlazar títulos del catálogo (relacionados / similares) ─────────────────
// Se busca en el catálogo y se guarda una copia de la tarjeta (título, portada, año…),
// así el detalle la muestra sin volver a pedirla.

const MAX = 20;

export default function BuscadorTitulos({
  seleccion, onChange, medioInicial, etiqueta,
}: { seleccion: TarjetaEnlazada[]; onChange: (t: TarjetaEnlazada[]) => void; medioInicial: Medio; etiqueta: string }) {
  const { preferencias } = useBiblioteca();
  const [medio, setMedio] = useState<Medio>(medioInicial);
  const [texto, setTexto] = useState("");
  const termino = useValorDiferido(texto.trim(), 450);
  const activa = termino.length >= 3;
  const consulta = useBusquedaCatalogo({ medio, q: termino, pagina: 1, sfw: preferencias.sfw }, activa);
  const resultados = activa ? (consulta.data?.items ?? []).slice(0, 8) : [];
  const elegido = (m: Medio, id: number) => seleccion.some(t => t.medio === m && t.id === id);
  const lleno = seleccion.length >= MAX;

  return (
    <div className="space-y-3">
      {seleccion.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {seleccion.map(t => (
            <li key={`${t.medio}-${t.id}`} className="flex items-center gap-3 p-2 pr-1 rounded-xl bg-[#16141e] border border-[#2a2140]">
              {t.img ? (
                <img src={t.img} alt="" className="w-10 h-14 rounded-lg object-cover shrink-0" loading="lazy" />
              ) : (
                <span className="w-10 h-14 rounded-lg bg-[#0d0b16] shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm text-[#f0eefa] truncate">{t.title}</p>
                <p className="text-[11px] text-[#8b82a8] uppercase tracking-wider">
                  {t.medio} {t.type && `· ${t.type}`} {t.year ? `· ${t.year}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChange(seleccion.filter(x => !(x.medio === t.medio && x.id === t.id)))}
                aria-label={`Quitar ${t.title}`}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8b82a8] hover:text-red-400 hover:bg-[#1c1928] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!lleno && (
        <div className="rounded-2xl border border-[#2a2140] bg-[#0d0b16] p-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex rounded-xl border border-[#2a2140] p-0.5 shrink-0" role="group" aria-label="Buscar en">
              {(["anime", "manga"] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMedio(m)}
                  aria-pressed={medio === m}
                  className={`h-9 px-3 rounded-[10px] text-xs font-semibold uppercase tracking-wider transition-colors ${medio === m ? "bg-[#946ed9] text-white" : "text-[#8b82a8] hover:text-[#f0eefa]"}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8b82a8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={texto}
                onChange={e => setTexto(e.target.value)}
                placeholder={`Buscar en el catálogo de ${medio}…`}
                aria-label={`${etiqueta}: buscar en el catálogo`}
                className={`${claseEntrada()} !h-10 pl-9`}
              />
              {activa && consulta.isFetching && (
                <Loader2 className="w-4 h-4 text-[#946ed9] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>
          </div>

          {texto.trim().length > 0 && texto.trim().length < 3 && (
            <p className="text-xs text-[#6f6886] mt-2.5 px-1">Escribe al menos 3 letras.</p>
          )}
          {activa && !consulta.isFetching && resultados.length === 0 && (
            <p className="text-xs text-[#6f6886] mt-2.5 px-1">
              {consulta.isError ? "El catálogo no respondió. Prueba de nuevo en un momento." : "No encontramos títulos con ese nombre."}
            </p>
          )}
          {resultados.length > 0 && (
            <ul className="mt-2 max-h-72 overflow-y-auto select-scrollbar">
              {resultados.map(r => {
                const ya = elegido(medio, r.id);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      disabled={ya}
                      onClick={() =>
                        onChange([
                          ...seleccion,
                          { medio, id: r.id, title: r.title, img: r.img, type: r.type, year: r.year ?? 0, score: r.score ?? 0 },
                        ])
                      }
                      className="w-full flex items-center gap-3 p-2 rounded-xl text-left hover:bg-[#16141e] disabled:opacity-60 transition-colors"
                    >
                      <img src={r.img} alt="" className="w-9 h-12 rounded-md object-cover shrink-0" loading="lazy" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-[#f0eefa] truncate">{r.title}</span>
                        <span className="block text-[11px] text-[#8b82a8]">{[r.type, r.year].filter(Boolean).join(" · ")}</span>
                      </span>
                      {ya ? <Check className="w-4 h-4 text-[#946ed9] shrink-0" /> : <Plus className="w-4 h-4 text-[#8b82a8] shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
