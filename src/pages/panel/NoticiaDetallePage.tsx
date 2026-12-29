import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookmarkCheck, ExternalLink, MessageSquare, RefreshCw } from "lucide-react";
import { useNoticia } from "../../api/consultasNoticias";
import { useBiblioteca } from "../../store/biblioteca";
import ContenidoNoticia from "../../components/noticias/ContenidoNoticia";
import { fechaLarga } from "../../components/noticias/fecha";

// ─── Noticia completa ────────────────────────────────────────────────────────

const botonSecundario =
  "h-10 px-4 rounded-xl text-sm font-semibold border border-[#2a2140] hover:border-[#946ed9]/60 hover:bg-[#16141e] inline-flex items-center gap-2 transition-colors";

export default function NoticiaDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { enBiblioteca } = useBiblioteca();
  const consulta = useNoticia(Number(id));
  const n = consulta.data;

  // Volver a donde estaba (conserva filtros y "Cargar más"); si entró por un enlace directo, al listado
  const volver = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/panel/noticias"));

  const barraVolver = (
    <button onClick={volver} className="inline-flex items-center gap-2 text-sm text-[#8b82a8] hover:text-[#f0eefa] mb-5 transition-colors">
      <ArrowLeft className="w-4 h-4" /> Noticias
    </button>
  );

  if (consulta.isPending) {
    return (
      <div className="max-w-3xl mx-auto" aria-busy="true">
        {barraVolver}
        <div className="h-8 w-4/5 rounded bg-[#16141e] animate-pulse mb-3" />
        <div className="h-4 w-1/3 rounded bg-[#16141e] animate-pulse mb-6" />
        <div className="aspect-[16/9] rounded-2xl bg-[#16141e] animate-pulse mb-6" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-4 rounded bg-[#16141e] animate-pulse mb-3" />
        ))}
      </div>
    );
  }

  if (consulta.isError || !n) {
    const noExiste = (consulta.error as { response?: { status?: number } } | null)?.response?.status === 404;
    return (
      <div className="max-w-3xl mx-auto">
        {barraVolver}
        <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-12 text-center">
          <p className="text-sm text-[#f0eefa] mb-1">{noExiste ? "No encontramos esa noticia." : "No pudimos cargar la noticia."}</p>
          <p className="text-xs text-[#8b82a8] mb-5">
            {noExiste ? "Puede que la hayan retirado de MyAnimeList." : "La fuente de noticias no respondió. Inténtalo de nuevo en un momento."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {!noExiste && (
              <button onClick={() => consulta.refetch()} className={botonSecundario}>
                <RefreshCw className="w-4 h-4" /> Reintentar
              </button>
            )}
            <Link to="/panel/noticias" className={botonSecundario}>Ver todas las noticias</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto">
      {barraVolver}

      <header className="mb-6">
        <h1
          lang="en"
          className="text-2xl sm:text-3xl font-semibold leading-tight tracking-wide mb-3"
          style={{ fontFamily: "'Oxanium', sans-serif" }}
        >
          {n.titulo}
        </h1>
        <p className="text-sm text-[#8b82a8] flex flex-wrap items-center gap-x-2 gap-y-1">
          {n.autor && (
            <>
              <span>
                Por{" "}
                {n.autorUrl ? (
                  <a href={n.autorUrl} target="_blank" rel="noopener noreferrer" className="text-[#c4bbd8] hover:text-[#b08ee8]">{n.autor}</a>
                ) : (
                  <span className="text-[#c4bbd8]">{n.autor}</span>
                )}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <time dateTime={n.fecha ?? undefined}>{fechaLarga(n.fecha)}</time>
          {n.comentarios != null && n.comentarios > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" /> {n.comentarios} comentarios
              </span>
            </>
          )}
        </p>
      </header>

      {n.relaciones.length > 0 && (
        <section aria-labelledby="titulos-relacionados" className="mb-8">
          <h2 id="titulos-relacionados" className="text-xs uppercase tracking-wider text-[#8b82a8] mb-2.5">
            Títulos de esta noticia
          </h2>
          <ul className="flex flex-wrap gap-2">
            {n.relaciones.map(r => {
              const guardado = Boolean(enBiblioteca(r.medio, r.id));
              return (
                <li key={`${r.medio}-${r.id}`}>
                  <Link
                    to={`/panel/${r.medio}/${r.id}`}
                    className={`h-9 pl-2 pr-3 rounded-xl border text-sm inline-flex items-center gap-2 max-w-full transition-colors ${
                      guardado
                        ? "border-[#946ed9]/50 bg-[#946ed9]/10 text-[#f0eefa] hover:border-[#946ed9]"
                        : "border-[#2a2140] bg-[#16141e] text-[#c4bbd8] hover:border-[#946ed9]/60"
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#0a0910] text-[#946ed9]">
                      {r.medio}
                    </span>
                    <span className="truncate">{r.nombre}</span>
                    {guardado && <BookmarkCheck className="w-4 h-4 text-[#946ed9] shrink-0" aria-label="En tu biblioteca" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ContenidoNoticia html={n.html} respaldo={n.img} />

      <footer className="mt-10 pt-5 border-t border-[#2a2140] flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
        <p className="text-xs text-[#8b82a8]">Fuente: MyAnimeList. Contenido original en inglés.</p>
        <div className="flex flex-wrap gap-2">
          {n.foroUrl && (
            <a href={n.foroUrl} target="_blank" rel="noopener noreferrer" className={botonSecundario}>
              <MessageSquare className="w-4 h-4" /> Comentarios
            </a>
          )}
          <a href={n.url} target="_blank" rel="noopener noreferrer" className={botonSecundario}>
            <ExternalLink className="w-4 h-4" /> Ver en MyAnimeList
          </a>
        </div>
      </footer>
    </article>
  );
}
