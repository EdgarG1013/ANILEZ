import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Clapperboard, Heart, ImageIcon, Plus, RefreshCw, Search, SquarePen, X } from "lucide-react";
import type { Medio } from "../../api/catalogoService";
import type { TituloPropioResumen } from "../../api/titulosPropiosService";
import { useTitulosPropios } from "../../api/consultasTitulosPropios";
import { ESTADOS_ANIME, ESTADOS_MANGA } from "../../store/biblioteca";
import Select from "../../components/ui/Select";

// ─── Mis títulos (anime y manga creados a mano) ──────────────────────────────

type Filtro = "todos" | Medio;
type Orden = "recientes" | "alfa" | "favoritos";

const ETIQUETA_ESTADO = Object.fromEntries([...ESTADOS_ANIME, ...ESTADOS_MANGA].map(e => [e.valor, e.etiqueta]));

const estiloPestana = (activa: boolean) =>
  `h-10 px-4 rounded-xl text-sm font-semibold border transition-colors ${
    activa ? "bg-[#946ed9] border-[#946ed9] text-white" : "bg-[#16141e] border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa]"
  }`;

export default function MisTitulosPage() {
  const consulta = useTitulosPropios();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [orden, setOrden] = useState<Orden>("recientes");
  const [texto, setTexto] = useState("");

  const titulos = useMemo(() => consulta.data ?? [], [consulta.data]);
  const visibles = useMemo(() => {
    const q = texto.trim().toLowerCase();
    const lista = titulos.filter(t => (filtro === "todos" || t.medio === filtro) && (!q || t.titulo.toLowerCase().includes(q)));
    if (orden === "alfa") return [...lista].sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
    if (orden === "favoritos") return [...lista].sort((a, b) => Number(b.favorito) - Number(a.favorito));
    return lista;
  }, [titulos, filtro, orden, texto]);
  const cuenta = (m: Medio) => titulos.filter(t => t.medio === m).length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-wider mb-1" style={{ fontFamily: "'Oxanium', sans-serif" }}>Mis títulos</h1>
          <p className="text-sm text-[#8b82a8] max-w-xl">
            Anime y manga que no están en el catálogo: créalos con su ficha completa y llévales el seguimiento como al resto.
          </p>
        </div>
        {titulos.length > 0 && (
          <Link
            to="/panel/mis-titulos/nuevo"
            className="h-11 px-5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)", fontFamily: "'Oxanium', sans-serif" }}
          >
            <Plus className="w-4 h-4" /> Crear título
          </Link>
        )}
      </div>

      {consulta.isPending ? (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <li key={i} className="aspect-[2/3] rounded-2xl bg-[#16141e] animate-pulse" />
          ))}
        </ul>
      ) : consulta.isError ? (
        <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-12 text-center">
          <p className="text-sm text-[#f0eefa] mb-4">No pudimos cargar tus títulos.</p>
          <button onClick={() => consulta.refetch()} className="h-10 px-4 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 inline-flex items-center gap-2">
            <RefreshCw className="w-4 h-4" /> Reintentar
          </button>
        </section>
      ) : titulos.length === 0 ? (
        <EstadoVacio />
      ) : (
        <>
          <div className="flex flex-col lg:flex-row gap-3 mb-5">
            <div className="flex flex-wrap gap-2">
              {([["todos", `Todo (${titulos.length})`], ["anime", `Anime (${cuenta("anime")})`], ["manga", `Manga (${cuenta("manga")})`]] as const).map(([v, e]) => (
                <button key={v} onClick={() => setFiltro(v)} aria-pressed={filtro === v} className={estiloPestana(filtro === v)} style={{ fontFamily: "'Oxanium', sans-serif" }}>
                  {e}
                </button>
              ))}
            </div>
            <div className="flex gap-2 flex-1 lg:justify-end">
              <div className="relative flex-1 lg:max-w-xs">
                <Search className="w-4 h-4 text-[#8b82a8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={texto}
                  onChange={e => setTexto(e.target.value)}
                  placeholder="Buscar en mis títulos"
                  aria-label="Buscar en mis títulos"
                  className="w-full h-10 bg-[#16141e] border border-[#2a2140] rounded-xl pl-9 pr-9 text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none focus:border-[#946ed9]"
                />
                {texto && (
                  <button onClick={() => setTexto("")} aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-[#8b82a8] hover:text-[#f0eefa]">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Select
                valor={orden}
                onChange={v => setOrden((v || "recientes") as Orden)}
                opciones={[
                  { valor: "recientes", etiqueta: "Editados hace poco" },
                  { valor: "alfa", etiqueta: "Alfabético (A-Z)" },
                  { valor: "favoritos", etiqueta: "Favoritos primero" },
                ]}
                className="w-48 shrink-0"
              />
            </div>
          </div>

          {visibles.length === 0 ? (
            <p className="text-sm text-[#8b82a8] text-center py-12">Ningún título coincide con la búsqueda.</p>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {visibles.map(t => (
                <li key={t.id}><Tarjeta t={t} /></li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Tarjeta({ t }: { t: TituloPropioResumen }) {
  const pct = t.total > 0 ? Math.min(100, (t.progreso / t.total) * 100) : 0;
  return (
    <Link to={`/panel/mis-titulos/${t.id}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#946ed9] rounded-2xl">
      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden border border-[#2a2140] bg-[#16141e] group-hover:border-[#946ed9]/60 transition-colors">
        {t.img ? (
          <img src={t.img} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#3a3150]">
            <ImageIcon className="w-8 h-8" />
            <span className="text-[11px] text-[#4a4360]">Sin portada</span>
          </div>
        )}
        <div className="absolute inset-x-0 top-0 p-2 flex justify-between items-start">
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur text-[#e6defa]">
            {t.medio}{t.tipo && ` · ${t.tipo}`}
          </span>
          {t.favorito && (
            <span className="w-6 h-6 rounded-full bg-black/60 backdrop-blur flex items-center justify-center" aria-label="Favorito">
              <Heart className="w-3.5 h-3.5 text-pink-400 fill-pink-400" />
            </span>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-2.5 pt-8 bg-gradient-to-t from-black/85 to-transparent">
          <p className="text-[11px] text-[#e6defa]">
            {ETIQUETA_ESTADO[t.estado] ?? t.estado}
            {t.total > 0 && <span className="text-[#c4bbd8]/80"> · {t.progreso}/{t.total}</span>}
          </p>
          {t.total > 0 && (
            <div className="mt-1.5 h-1 rounded-full bg-white/15 overflow-hidden" aria-hidden="true">
              <div className="h-full bg-[#b08ee8]" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-[#f0eefa] line-clamp-2 leading-snug group-hover:text-[#b08ee8] transition-colors">{t.titulo}</p>
      <p className="text-xs text-[#8b82a8] mt-0.5">{[t.year || null, t.generos.slice(0, 2).join(", ") || null].filter(Boolean).join(" · ")}</p>
    </Link>
  );
}

function EstadoVacio() {
  return (
    <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-14 text-center">
      <span className="w-12 h-12 rounded-2xl bg-[#946ed9]/15 text-[#946ed9] flex items-center justify-center mx-auto mb-4">
        <SquarePen className="w-6 h-6" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold mb-1" style={{ fontFamily: "'Oxanium', sans-serif" }}>¿No encuentras un título en el catálogo?</h2>
      <p className="text-sm text-[#8b82a8] max-w-md mx-auto mb-6">
        Un anime de nicho, un manga independiente, una obra que aún no llega a MyAnimeList… Créalo tú con portada, personajes,
        episodios y todo lo demás. Un asistente te guía paso a paso.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link to="/panel/mis-titulos/nuevo" className="h-11 px-5 rounded-xl text-sm font-semibold bg-[#946ed9] text-white hover:bg-[#b08ee8] inline-flex items-center gap-2 transition-colors">
          <Clapperboard className="w-4 h-4" /> Crear un anime
        </Link>
        <Link to="/panel/mis-titulos/nuevo?medio=manga" className="h-11 px-5 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 inline-flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> Crear un manga
        </Link>
      </div>
    </section>
  );
}
