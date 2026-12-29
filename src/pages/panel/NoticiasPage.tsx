import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BellRing, Loader2, Newspaper, RefreshCw, Search, X } from "lucide-react";
import { useEtiquetasNoticias, useNoticias, type FuenteNoticias } from "../../api/consultasNoticias";
import { useValorDiferido } from "../../api/consultas";
import { useBiblioteca } from "../../store/biblioteca";
import TarjetaNoticia, { TarjetaNoticiaCargando } from "../../components/noticias/TarjetaNoticia";

// ─── Noticias de anime y manga ───────────────────────────────────────────────
// "Todas": el feed completo de MyAnimeList (vía Tenrai), con búsqueda y etiquetas.
// "De mi biblioteca": solo las que tratan de títulos guardados por el usuario.
// La pestaña, la búsqueda y la etiqueta quedan en la URL (?filtro, ?q, ?etiqueta).

const estiloPestana = (activa: boolean) =>
  `h-10 px-4 rounded-xl text-sm font-semibold border transition-colors ${
    activa
      ? "bg-[#946ed9] border-[#946ed9] text-white"
      : "bg-[#16141e] border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa]"
  }`;

const campo =
  "h-10 bg-[#16141e] border border-[#2a2140] rounded-xl text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none focus:border-[#946ed9] transition-colors";

export default function NoticiasPage() {
  const [params, setParams] = useSearchParams();
  const fuente: FuenteNoticias = params.get("filtro") === "biblioteca" ? "biblioteca" : "todas";
  const etiqueta = params.get("etiqueta") ?? "";
  const [texto, setTexto] = useState(params.get("q") ?? "");
  const q = useValorDiferido(texto.trim(), 450);
  const { preferencias } = useBiblioteca();
  const etiquetas = useEtiquetasNoticias();

  const consulta = useNoticias(fuente, { q, etiqueta, sfw: preferencias.sfw });
  const noticias = consulta.data?.pages.flatMap(p => p.items) ?? [];
  const filtrando = fuente === "todas" && Boolean(q || etiqueta);

  function cambiar(cambios: Record<string, string | null>) {
    setParams(
      prev => {
        const siguiente = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(cambios)) {
          if (v) siguiente.set(k, v);
          else siguiente.delete(k);
        }
        return siguiente;
      },
      { replace: true },
    );
  }

  function buscar(valor: string) {
    setTexto(valor);
    cambiar({ q: valor.trim() || null });
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-wider mb-1" style={{ fontFamily: "'Oxanium', sans-serif" }}>
        Noticias
      </h1>
      <p className="text-sm text-[#8b82a8] mb-5">
        Lo último del anime y el manga, de MyAnimeList. Las noticias están en inglés.
      </p>

      <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Qué noticias mostrar">
        <button
          role="tab"
          aria-selected={fuente === "todas"}
          onClick={() => cambiar({ filtro: null })}
          className={estiloPestana(fuente === "todas")}
          style={{ fontFamily: "'Oxanium', sans-serif" }}
        >
          Todas
        </button>
        <button
          role="tab"
          aria-selected={fuente === "biblioteca"}
          onClick={() => cambiar({ filtro: "biblioteca" })}
          className={estiloPestana(fuente === "biblioteca")}
          style={{ fontFamily: "'Oxanium', sans-serif" }}
        >
          De mi biblioteca
        </button>
      </div>

      {fuente === "todas" && (
        <div className="flex flex-col sm:flex-row gap-2 mb-5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8b82a8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={texto}
              onChange={e => buscar(e.target.value)}
              placeholder="Buscar noticias (en inglés)"
              aria-label="Buscar noticias"
              maxLength={300}
              className={`${campo} w-full pl-9 pr-9`}
            />
            {texto && (
              <button
                onClick={() => buscar("")}
                aria-label="Borrar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-[#8b82a8] hover:text-[#f0eefa]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <select
            value={etiqueta}
            onChange={e => cambiar({ etiqueta: e.target.value || null })}
            aria-label="Filtrar por etiqueta"
            className={`${campo} px-3 sm:w-56`}
          >
            <option value="">Todas las etiquetas</option>
            {(etiquetas.data ?? []).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
            {etiqueta && !etiquetas.data?.includes(etiqueta) && <option value={etiqueta}>{etiqueta}</option>}
          </select>
        </div>
      )}

      {fuente === "biblioteca" && noticias.length > 0 && (
        <p className="text-xs text-[#8b82a8] mb-4 flex items-center gap-1.5">
          <BellRing className="w-3.5 h-3.5 text-[#946ed9]" aria-hidden="true" />
          Noticias de los títulos que tienes guardados. Revisamos las nuevas cada hora.
        </p>
      )}

      {consulta.isPending ? (
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <li key={i}><TarjetaNoticiaCargando /></li>)}
        </ul>
      ) : consulta.isError && noticias.length === 0 ? (
        <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-12 text-center">
          <p className="text-sm text-[#f0eefa] mb-1">No pudimos cargar las noticias.</p>
          <p className="text-xs text-[#8b82a8] mb-5">La fuente de noticias no respondió. Inténtalo de nuevo en un momento.</p>
          <button
            onClick={() => consulta.refetch()}
            className="h-10 px-4 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Reintentar
          </button>
        </section>
      ) : noticias.length === 0 ? (
        <EstadoVacio fuente={fuente} filtrando={filtrando} />
      ) : (
        <>
          <ul className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity ${consulta.isPlaceholderData ? "opacity-60" : ""}`}>
            {noticias.map(n => (
              <li key={n.id}><TarjetaNoticia noticia={n} /></li>
            ))}
          </ul>
          {consulta.hasNextPage && (
            <div className="flex justify-center mt-6">
              <button
                onClick={() => consulta.fetchNextPage()}
                disabled={consulta.isFetchingNextPage}
                className="h-11 px-6 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 hover:bg-[#16141e] disabled:opacity-60 inline-flex items-center gap-2 transition-colors"
                style={{ fontFamily: "'Oxanium', sans-serif" }}
              >
                {consulta.isFetchingNextPage && <Loader2 className="w-4 h-4 animate-spin" />}
                {consulta.isFetchingNextPage ? "Cargando…" : "Cargar más noticias"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function EstadoVacio({ fuente, filtrando }: { fuente: FuenteNoticias; filtrando: boolean }) {
  if (fuente === "biblioteca") {
    return (
      <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-14 text-center">
        <span className="w-12 h-12 rounded-2xl bg-[#946ed9]/15 text-[#946ed9] flex items-center justify-center mx-auto mb-4">
          <BellRing className="w-6 h-6" aria-hidden="true" />
        </span>
        <h2 className="text-lg font-semibold mb-1" style={{ fontFamily: "'Oxanium', sans-serif" }}>
          Todavía no hay noticias de tus títulos
        </h2>
        <p className="text-sm text-[#8b82a8] max-w-md mx-auto mb-5">
          Revisamos las noticias nuevas cada hora y te avisamos cuando alguna trate de un anime o manga de tu biblioteca.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/panel/catalogo-anime" className="h-10 px-4 rounded-xl text-sm font-semibold bg-[#946ed9] text-white hover:bg-[#b08ee8] inline-flex items-center transition-colors">
            Explorar el catálogo
          </Link>
          <Link to="/panel/configuracion#notificaciones" className="h-10 px-4 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 inline-flex items-center">
            Ajustes de notificaciones
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-14 text-center">
      <Newspaper className="w-8 h-8 text-[#4a4360] mx-auto mb-3" aria-hidden="true" />
      <p className="text-sm text-[#f0eefa]">{filtrando ? "No encontramos noticias con esos filtros." : "No hay noticias por ahora."}</p>
      {filtrando && <p className="text-xs text-[#8b82a8] mt-1">Prueba con otras palabras (en inglés) u otra etiqueta.</p>}
    </section>
  );
}
