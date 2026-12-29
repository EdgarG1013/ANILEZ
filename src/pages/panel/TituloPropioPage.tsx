import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Heart, Minus, Pencil, Plus, SquarePen, Star, StickyNote, Trash2, Tv } from "lucide-react";
import type { AnimeDetalle } from "../../api/catalogoService";
import type { TarjetaEnlazada, TituloPropio } from "../../api/titulosPropiosService";
import { useEliminarTituloPropio, useSeguimientoPropio, useTituloPropio } from "../../api/consultasTitulosPropios";
import { ESTADOS_ANIME, ESTADOS_MANGA, type Estado } from "../../store/biblioteca";
import AnimeSynopsis from "../../components/anime/AnimeSynopsis";
import AnimeTrailer from "../../components/anime/AnimeTrailer";
import AnimeCharacters from "../../components/anime/AnimeCharacters";
import AnimeEpisodes from "../../components/anime/AnimeEpisodes";
import AnimeInfoSidebar from "../../components/anime/AnimeInfoSidebar";
import AnimeStreaming from "../../components/anime/AnimeStreaming";
import AnimeOfficialSite from "../../components/anime/AnimeOfficialSite";
import AnimeHorizontalCarousel from "../../components/anime/AnimeHorizontalCarousel";
import DetalleSkeleton from "../../components/compartido/DetalleSkeleton";
import DeleteConfirmModal from "../../components/compartido/DeleteConfirmModal";
import Select from "../../components/ui/Select";

// ─── Detalle de un título propio ─────────────────────────────────────────────
// Misma presentación que el detalle del catálogo (reutiliza sus secciones), con el
// seguimiento editable en la cabecera y acciones para editar o eliminar.

const tarjetaInfo = "bg-card rounded-2xl p-5 border border-border";
const sombra = { boxShadow: "0 10px 30px rgba(0,0,0,0.4)" };

function InfoFila({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <dt className="text-muted-foreground text-xs shrink-0">{label}</dt>
      <dd className="text-muted-foreground text-xs text-right font-medium">{value}</dd>
    </div>
  );
}

export default function TituloPropioPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const consulta = useTituloPropio(id);

  if (consulta.isPending) return <DetalleSkeleton />;
  if (consulta.isError || !consulta.data) {
    return (
      <div className="max-w-xl mx-auto text-center py-16">
        <SquarePen className="w-8 h-8 text-[#4a4360] mx-auto mb-3" />
        <p className="text-[#f0eefa] mb-1">No encontramos ese título.</p>
        <p className="text-sm text-[#8b82a8] mb-5">Puede que lo hayas eliminado.</p>
        <button onClick={() => navigate("/panel/mis-titulos")} className="text-sm text-[#b08ee8] hover:text-[#f0eefa]">Ir a mis títulos</button>
      </div>
    );
  }
  return <Detalle t={consulta.data} />;
}

function Detalle({ t }: { t: TituloPropio }) {
  const navigate = useNavigate();
  const seguimiento = useSeguimientoPropio(t.id);
  const eliminar = useEliminarTituloPropio();
  const [confirmar, setConfirmar] = useState(false);
  const d = t.datos;
  const anime = t.medio === "anime";
  const total = (anime ? d.eps : d.capitulos) ?? 0;
  const estados = anime ? ESTADOS_ANIME : ESTADOS_MANGA;
  const fondo = d.banner || d.img;

  const volver = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/panel/mis-titulos"));
  const abrirEnlazado = (_id: number, item: unknown) => {
    const tarjeta = item as TarjetaEnlazada;
    navigate(`/panel/${tarjeta.medio}/${tarjeta.id}`);
  };
  const cambiarProgreso = (n: number) => {
    const progreso = Math.max(0, total ? Math.min(total, n) : n);
    seguimiento.mutate({ progreso, ...(total && progreso === total && t.estado !== "completado" ? { estado: "completado" as Estado } : {}) });
  };

  // Las secciones del catálogo esperan un AnimeDetalle: la ficha propia ya tiene esa forma
  const comoAnime = { id: 0, ...d } as unknown as AnimeDetalle;
  const datosFila = [
    d.score ? `★ ${d.score}` : null,
    anime ? d.estudio : d.autores?.join(", "),
    d.year || null,
    total ? `${total} ${anime ? "episodios" : "capítulos"}` : null,
    anime ? d.clasificacion : null,
  ].filter(Boolean) as (string | number)[];

  return (
    <div>
      {/* Cabecera */}
      <div className="relative overflow-hidden rounded-2xl">
        <div className="absolute inset-0">
          {fondo && <img src={fondo} alt="" className="w-full h-full object-cover" style={{ objectPosition: "center 20%" }} />}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(10,9,16,0.95) 0%, rgba(10,9,16,0.7) 55%, rgba(10,9,16,0.35) 100%)" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, #0a0910 0%, rgba(10,9,16,0) 50%)" }} />
        </div>

        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-10">
          <div className="flex items-center justify-between gap-2 mb-10 sm:mb-16">
            <button
              onClick={volver}
              className="flex items-center gap-1.5 px-3 h-9 rounded-xl text-sm text-white hover:bg-white/10"
              style={{ backgroundColor: "rgba(255,255,255,0.08)", backdropFilter: "blur(4px)" }}
            >
              <ArrowLeft size={16} /> Volver
            </button>
            <div className="flex gap-2">
              <Link
                to={`/panel/mis-titulos/${t.id}/editar`}
                className="flex items-center gap-1.5 px-3 h-9 rounded-xl text-sm text-white hover:bg-white/15"
                style={{ backgroundColor: "rgba(255,255,255,0.08)", backdropFilter: "blur(4px)" }}
              >
                <Pencil size={15} /> Editar
              </Link>
              <button
                onClick={() => setConfirmar(true)}
                aria-label="Eliminar título"
                className="w-9 h-9 flex items-center justify-center rounded-xl text-white hover:bg-red-500/40"
                style={{ backgroundColor: "rgba(255,255,255,0.08)", backdropFilter: "blur(4px)" }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          <div className="flex gap-8 items-end">
            <div className="hidden md:block shrink-0">
              {d.img ? (
                <img src={d.img} alt={d.titulo} className="w-[180px] rounded-2xl shadow-2xl border border-[#2a2140]" style={{ aspectRatio: "2/3", objectFit: "cover" }} />
              ) : (
                <div className="w-[180px] aspect-[2/3] rounded-2xl border border-[#2a2140] bg-[#16141e]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs px-2.5 py-1 rounded-full text-white font-semibold inline-flex items-center gap-1" style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)" }}>
                  <SquarePen size={12} /> Título propio
                </span>
                {[anime ? "Anime" : "Manga", d.tipo, d.estado].filter(Boolean).map(b => (
                  <span key={b} className="text-xs px-2.5 py-1 rounded-full text-white" style={{ backgroundColor: "rgba(255,255,255,0.18)", backdropFilter: "blur(4px)" }}>
                    {b}
                  </span>
                ))}
              </div>
              <h1 className="text-white mb-1 font-extrabold leading-tight tracking-tight break-words" style={{ fontFamily: "'Oxanium', sans-serif", fontSize: "clamp(1.5rem, 3vw, 2.5rem)" }}>
                {d.titulo}
              </h1>
              {(d.tituloIngles || d.tituloJapones) && (
                <p className="text-white/60 mb-4">{[d.tituloIngles, d.tituloJapones].filter(Boolean).join(" · ")}</p>
              )}
              {datosFila.length > 0 && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4 text-white/80 text-sm">
                  {datosFila.map((x, i) => (
                    <span key={i} className="inline-flex items-center gap-3">
                      {i > 0 && <span className="text-white/30">|</span>}
                      {x}
                    </span>
                  ))}
                </p>
              )}
              {d.generos.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {d.generos.map(g => (
                    <span key={g} className="text-xs px-2.5 py-1 rounded-full text-white border" style={{ borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.1)" }}>{g}</span>
                  ))}
                </div>
              )}

              {/* Seguimiento */}
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  valor={t.estado}
                  onChange={v => v && seguimiento.mutate({ estado: v as Estado, ...(v === "completado" && total ? { progreso: total } : {}) })}
                  opciones={estados}
                  className="w-40"
                />
                <div className="flex items-center h-10 rounded-xl bg-[#16141e] border border-[#2a2140]" role="group" aria-label="Progreso">
                  <button onClick={() => cambiarProgreso(t.progreso - 1)} disabled={t.progreso <= 0} aria-label="Restar uno" className="w-9 h-full flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa] disabled:opacity-30">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-1 text-sm text-[#f0eefa] tabular-nums min-w-[4.5rem] text-center">
                    {t.progreso}{total ? ` / ${total}` : ""} <span className="text-[#8b82a8] text-xs">{anime ? "eps." : "caps."}</span>
                  </span>
                  <button onClick={() => cambiarProgreso(t.progreso + 1)} disabled={total > 0 && t.progreso >= total} aria-label="Sumar uno" className="w-9 h-full flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa] disabled:opacity-30">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={() => seguimiento.mutate({ favorito: !t.favorito })}
                  aria-pressed={t.favorito}
                  aria-label={t.favorito ? "Quitar de favoritos" : "Marcar como favorito"}
                  className="w-10 h-10 rounded-xl bg-[#16141e] border border-[#2a2140] flex items-center justify-center hover:border-pink-400/50"
                >
                  <Heart className={`w-4 h-4 ${t.favorito ? "text-pink-400 fill-pink-400" : "text-[#8b82a8]"}`} />
                </button>
              </div>
              {seguimiento.isError && <p className="text-xs text-red-300 mt-2">No pudimos guardar el cambio. Inténtalo de nuevo.</p>}
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10 min-w-0">
            {d.sinopsis ? <AnimeSynopsis sinopsis={d.sinopsis} /> : <SinDatos texto="Aún no tiene sinopsis." id={t.id} />}
            {anime && d.trailerYtId && <AnimeTrailer trailerYtId={d.trailerYtId} />}
            <AnimeCharacters personajes={d.personajes} />
            {anime && <AnimeEpisodes episodios={d.episodios ?? []} />}
            {d.relacionados.length > 0 && (
              <AnimeHorizontalCarousel titulo="Relacionados" icono={<Tv size={16} className="text-muted-foreground" />} items={d.relacionados} onSeleccionar={abrirEnlazado} />
            )}
            {d.similares.length > 0 && (
              <AnimeHorizontalCarousel titulo={anime ? "Similares" : "Recomendados"} icono={<Star size={16} className="text-muted-foreground" />} items={d.similares} onSeleccionar={abrirEnlazado} />
            )}
          </div>

          <div className="space-y-6 min-w-0">
            <Puntuacion t={t} onCambiar={puntuacion => seguimiento.mutate({ puntuacion })} />
            {anime ? (
              <AnimeInfoSidebar anime={comoAnime} />
            ) : (
              <div className={tarjetaInfo} style={sombra}>
                <h3 className="text-foreground mb-4 text-sm font-semibold">Información</h3>
                <dl className="space-y-3">
                  <InfoFila label="Puntuación" value={d.score ? `${d.score} / 10` : "—"} />
                  <InfoFila label="Votos" value={d.votos ? d.votos.toLocaleString("es") : "—"} />
                  <InfoFila label="Ranking" value={d.rank ? `#${d.rank}` : "—"} />
                  <InfoFila label="Popularidad" value={d.popularidad ? `#${d.popularidad}` : "—"} />
                  <InfoFila label="Tipo" value={d.tipo || "—"} />
                  <InfoFila label="Año" value={d.year ? String(d.year) : "—"} />
                  <InfoFila label="Capítulos" value={d.capitulos ? String(d.capitulos) : "—"} />
                  <InfoFila label="Volúmenes" value={d.volumenes ? String(d.volumenes) : "—"} />
                  <InfoFila label="Estado" value={d.estado || "—"} />
                  <InfoFila label="Fuente" value={d.fuente || "—"} />
                  {d.autores?.[0] && <InfoFila label="Autor" value={d.autores.join(", ")} />}
                </dl>
              </div>
            )}
            {anime && <AnimeStreaming streaming={d.streaming ?? []} />}
            <AnimeOfficialSite externales={d.externales} />
          </div>
        </div>
      </main>

      <DeleteConfirmModal
        isOpen={confirmar}
        onClose={() => setConfirmar(false)}
        isDeleting={eliminar.isPending}
        onConfirm={() =>
          eliminar.mutate(t.id, {
            onSuccess: () => navigate("/panel/mis-titulos", { replace: true }),
            onSettled: () => setConfirmar(false),
          })
        }
        title={d.titulo}
        itemLabel="título propio"
        mensaje={<>Se eliminará <strong>{d.titulo}</strong> con su ficha, su seguimiento y las imágenes que subiste. Esta acción no se puede deshacer.</>}
      />
    </div>
  );
}

function Puntuacion({ t, onCambiar }: { t: TituloPropio; onCambiar: (n: number) => void }) {
  return (
    <div className={tarjetaInfo} style={sombra}>
      <h3 className="text-foreground mb-3 text-sm font-semibold">Tu seguimiento</h3>
      <div className="flex gap-0.5 mb-1" role="radiogroup" aria-label="Tu puntuación">
        {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
          <button key={n} role="radio" aria-checked={t.puntuacion === n} aria-label={`${n} de 10`} onClick={() => onCambiar(t.puntuacion === n ? 0 : n)} className="w-7 h-8 flex items-center justify-center rounded-md hover:bg-secondary">
            <Star className={`w-4 h-4 ${n <= t.puntuacion ? "text-yellow-400 fill-yellow-400" : "text-[#3a3150]"}`} />
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mb-3">{t.puntuacion ? `${t.puntuacion} / 10` : "Sin puntuar"}</p>
      {t.notas && (
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1.5"><StickyNote className="w-3.5 h-3.5" /> Notas</p>
          <p className="text-sm text-[#c4bbd8] whitespace-pre-line break-words">{t.notas}</p>
        </div>
      )}
    </div>
  );
}

function SinDatos({ texto, id }: { texto: string; id: string }) {
  return (
    <div className="p-5 rounded-2xl border border-dashed border-border text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-3">
      {texto}
      <Link to={`/panel/mis-titulos/${id}/editar`} className="text-[#b08ee8] hover:text-[#f0eefa] font-medium">Completar la ficha</Link>
    </div>
  );
}
