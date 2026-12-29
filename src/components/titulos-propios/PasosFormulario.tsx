import { useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, Clapperboard, Heart, Play, Star } from "lucide-react";
import type { Medio } from "../../api/catalogoService";
import { ESTADOS_ANIME, ESTADOS_MANGA } from "../../store/biblioteca";
import { Campo, CampoNumero, Chip, EntradaEtiquetas, Interruptor, ListaTextos, SelectorChips } from "./campos";
import { claseArea, claseEntrada } from "./estilos";
import SelectorImagen from "./SelectorImagen";
import BuscadorTitulos from "./BuscadorTitulos";
import { EditorEnlaces, EditorEpisodios, EditorPersonajes } from "./editores";
import {
  CLASIFICACIONES, DURACIONES, ESTADOS_EMISION, estadoEquivalente, FUENTES, GENEROS_SUGERIDOS, idDeYoutube,
  SUGERENCIAS_EXTERNOS, SUGERENCIAS_STREAMING, TIPOS_PROPIOS, totalDe,
  type Errores, type Formulario,
} from "./formulario";

// ─── Pasos del asistente de títulos propios ──────────────────────────────────

export interface PasoProps {
  f: Formulario;
  set: (cambios: Partial<Formulario>) => void;
  errores: Errores;
}

const ANIO_ACTUAL = new Date().getFullYear();

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-[#f0eefa]" style={{ fontFamily: "'Oxanium', sans-serif" }}>{titulo}</h3>
        {descripcion && <p className="text-xs text-[#8b82a8] mt-0.5">{descripcion}</p>}
      </div>
      {children}
    </section>
  );
}

const separador = <hr className="border-[#2a2140]" />;

// ─── 1. Lo básico ────────────────────────────────────────────────────────────

export function PasoBasico({ f, set, errores }: PasoProps) {
  const cambiarMedio = (medio: Medio) => {
    if (medio === f.medio) return;
    set({
      medio,
      estado: estadoEquivalente(f.estado, medio),
      tipo: TIPOS_PROPIOS[medio].includes(f.tipo) ? f.tipo : "",
      estadoEmision: "",
    });
  };
  const anime = f.medio === "anime";

  return (
    <div className="space-y-7">
      <Campo etiqueta="¿Qué vas a crear?">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Medio">
          {([
            ["anime", "Anime", "Series, películas, OVA…", Clapperboard],
            ["manga", "Manga", "Manga, manhwa, novelas…", BookOpen],
          ] as const).map(([valor, nombre, detalle, Icono]) => (
            <button
              key={valor}
              type="button"
              role="radio"
              aria-checked={f.medio === valor}
              onClick={() => cambiarMedio(valor)}
              className={`flex items-center gap-3 p-3 sm:p-4 rounded-2xl border text-left transition-colors ${
                f.medio === valor ? "border-[#946ed9] bg-[#946ed9]/12" : "border-[#2a2140] bg-[#0d0b16] hover:border-[#946ed9]/50"
              }`}
            >
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${f.medio === valor ? "bg-[#946ed9] text-white" : "bg-[#16141e] text-[#8b82a8]"}`}>
                <Icono className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#f0eefa]">{nombre}</span>
                <span className="block text-xs text-[#8b82a8] truncate">{detalle}</span>
              </span>
            </button>
          ))}
        </div>
      </Campo>

      <Campo etiqueta="Título" htmlFor="tp-titulo" error={errores.titulo} contador={f.titulo.length > 150 ? { actual: f.titulo.length, max: 200 } : undefined}>
        <input
          id="tp-titulo"
          value={f.titulo}
          onChange={e => set({ titulo: e.target.value })}
          placeholder={anime ? "Ej.: Crónicas del Viento Azul" : "Ej.: La Biblioteca de Medianoche"}
          maxLength={220}
          className={`${claseEntrada(Boolean(errores.titulo))} !h-12 !text-base`}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Título en inglés" htmlFor="tp-en" opcional error={errores.tituloIngles}>
          <input id="tp-en" value={f.tituloIngles} onChange={e => set({ tituloIngles: e.target.value })} maxLength={200} placeholder="Si tiene uno" className={claseEntrada()} />
        </Campo>
        <Campo etiqueta="Título original" htmlFor="tp-jp" opcional error={errores.tituloJapones} ayuda="En japonés, coreano… como aparezca en la obra.">
          <input id="tp-jp" value={f.tituloJapones} onChange={e => set({ tituloJapones: e.target.value })} maxLength={200} placeholder="Ej.: 青い風の記録" className={claseEntrada()} />
        </Campo>
      </div>

      {separador}

      <Campo etiqueta="Tipo">
        <SelectorChips opciones={TIPOS_PROPIOS[f.medio]} valor={f.tipo} onChange={tipo => set({ tipo })} etiquetaGrupo="Tipo" maxOtro={30} />
      </Campo>

      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
        <Campo etiqueta={anime ? "Estado de emisión" : "Estado de publicación"}>
          <SelectorChips opciones={ESTADOS_EMISION[f.medio]} valor={f.estadoEmision} onChange={estadoEmision => set({ estadoEmision })} etiquetaGrupo="Estado" />
        </Campo>
        <Campo etiqueta={anime ? "Año de estreno" : "Año de inicio"} htmlFor="tp-anio" error={errores.year}>
          <CampoNumero id="tp-anio" valor={f.year} onChange={year => set({ year })} min={1900} max={2100} inicial={ANIO_ACTUAL} placeholder={String(ANIO_ACTUAL)} error={Boolean(errores.year)} />
        </Campo>
      </div>

      <Campo etiqueta="Géneros" htmlFor="tp-generos" error={errores.generos} ayuda="Toca las sugerencias o escribe uno y pulsa Enter.">
        <EntradaEtiquetas id="tp-generos" valores={f.generos} onChange={generos => set({ generos })} sugerencias={GENEROS_SUGERIDOS} placeholder="Escribe un género…" max={20} />
      </Campo>

      <Campo etiqueta="Sinopsis" htmlFor="tp-sinopsis" error={errores.sinopsis} contador={{ actual: f.sinopsis.length, max: 5000 }}>
        <textarea
          id="tp-sinopsis"
          value={f.sinopsis}
          onChange={e => set({ sinopsis: e.target.value })}
          rows={6}
          placeholder="¿De qué trata? Un par de párrafos bastan."
          className={claseArea(Boolean(errores.sinopsis))}
        />
      </Campo>
    </div>
  );
}

// ─── 2. Imágenes ─────────────────────────────────────────────────────────────

export function PasoImagenes({ f, set, errores }: PasoProps) {
  return (
    <div className="space-y-7">
      <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
        <SelectorImagen
          etiqueta="Portada"
          forma="portada"
          valor={f.img}
          onChange={img => set({ img })}
          error={errores.img}
          ayuda="Vertical (2:3), como un póster. Se usa en las tarjetas y en el detalle."
        />
        {f.medio === "anime" ? (
          <SelectorImagen
            etiqueta="Banner"
            forma="banner"
            valor={f.banner}
            onChange={banner => set({ banner })}
            error={errores.banner}
            opcional
            ayuda="Horizontal, de fondo en la cabecera del detalle. Si no pones uno, se usa la portada."
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-[#2a2140] p-5 text-sm text-[#8b82a8] self-start">
            En el detalle de un manga la portada también se usa como fondo de la cabecera, así que con ella basta.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── 3. Ficha técnica ────────────────────────────────────────────────────────

export function PasoFicha({ f, set, errores }: PasoProps) {
  const [estadisticas, setEstadisticas] = useState(Boolean(f.score || f.votos || f.rank || f.popularidad));
  const anime = f.medio === "anime";
  const idTrailer = idDeYoutube(f.trailer);

  return (
    <div className="space-y-7">
      {anime ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Estudio" htmlFor="tp-estudio" error={errores.estudio}>
              <input id="tp-estudio" value={f.estudio} onChange={e => set({ estudio: e.target.value })} maxLength={100} placeholder="Quién lo animó" className={claseEntrada()} />
            </Campo>
            <Campo etiqueta="Episodios" htmlFor="tp-eps" error={errores.eps} ayuda="Déjalo vacío si aún no se sabe.">
              <CampoNumero id="tp-eps" valor={f.eps} onChange={eps => set({ eps })} min={0} max={10000} inicial={12} placeholder="¿Cuántos?" error={Boolean(errores.eps)} />
            </Campo>
          </div>
          <Campo etiqueta="Duración" htmlFor="tp-duracion" error={errores.duracion}>
            <SelectorChips opciones={DURACIONES} valor={f.duracion} onChange={duracion => set({ duracion })} etiquetaGrupo="Duración" />
          </Campo>
          <Campo etiqueta="Clasificación por edad">
            <SelectorChips opciones={CLASIFICACIONES} valor={f.clasificacion} onChange={clasificacion => set({ clasificacion })} etiquetaGrupo="Clasificación" maxOtro={60} />
          </Campo>
        </>
      ) : (
        <>
          <Campo etiqueta="Autores" htmlFor="tp-autores" ayuda="Historia y dibujo. Escribe un nombre y pulsa Enter.">
            <EntradaEtiquetas id="tp-autores" valores={f.autores} onChange={autores => set({ autores })} placeholder="Nombre del autor…" max={20} maxLargo={100} />
          </Campo>
          <div className="grid gap-4 grid-cols-2">
            <Campo etiqueta="Capítulos" htmlFor="tp-caps" error={errores.capitulos}>
              <CampoNumero id="tp-caps" valor={f.capitulos} onChange={capitulos => set({ capitulos })} inicial={1} placeholder="¿Cuántos?" />
            </Campo>
            <Campo etiqueta="Volúmenes" htmlFor="tp-vols" error={errores.volumenes}>
              <CampoNumero id="tp-vols" valor={f.volumenes} onChange={volumenes => set({ volumenes })} inicial={1} placeholder="¿Cuántos?" />
            </Campo>
          </div>
        </>
      )}

      <Campo etiqueta="Fuente" ayuda="De dónde sale la historia.">
        <SelectorChips opciones={FUENTES[f.medio]} valor={f.fuente} onChange={fuente => set({ fuente })} etiquetaGrupo="Fuente" maxOtro={60} />
      </Campo>

      {anime && (
        <Campo etiqueta="Tráiler" htmlFor="tp-trailer" opcional error={errores.trailer} ayuda="Pega el enlace del video de YouTube.">
          <input
            id="tp-trailer"
            value={f.trailer}
            onChange={e => set({ trailer: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=…"
            className={claseEntrada(Boolean(errores.trailer))}
          />
          {idTrailer && (
            <div className="mt-2 flex items-center gap-3 p-2 rounded-xl bg-[#16141e] border border-[#2a2140] max-w-md">
              <span className="relative w-28 aspect-video rounded-lg overflow-hidden shrink-0 bg-black">
                <img src={`https://i.ytimg.com/vi/${idTrailer}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center"><Play className="w-5 h-5 text-white drop-shadow" fill="currentColor" /></span>
              </span>
              <span className="text-xs text-[#c4bbd8]">Video encontrado. Se verá en la sección «Tráiler» del detalle.</span>
            </div>
          )}
        </Campo>
      )}

      {separador}

      <div>
        <button
          type="button"
          onClick={() => setEstadisticas(v => !v)}
          aria-expanded={estadisticas}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <span>
            <span className="block text-base font-semibold text-[#f0eefa]" style={{ fontFamily: "'Oxanium', sans-serif" }}>Estadísticas</span>
            <span className="block text-xs text-[#8b82a8] mt-0.5">Puntuación general, votos y rankings, si los conoces de otro sitio. Es opcional.</span>
          </span>
          <ChevronDown className={`w-5 h-5 text-[#8b82a8] shrink-0 transition-transform ${estadisticas ? "rotate-180" : ""}`} />
        </button>
        {estadisticas && (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mt-4">
            <Campo etiqueta="Puntuación" htmlFor="tp-score" error={errores.score}>
              <CampoNumero id="tp-score" valor={f.score} onChange={score => set({ score })} min={0} max={10} paso={0.1} decimales inicial={7} sufijo="/10" />
            </Campo>
            <Campo etiqueta="Votos" htmlFor="tp-votos">
              <CampoNumero id="tp-votos" valor={f.votos} onChange={votos => set({ votos })} max={1_000_000_000} paso={100} />
            </Campo>
            <Campo etiqueta="Ranking" htmlFor="tp-rank">
              <CampoNumero id="tp-rank" valor={f.rank} onChange={rank => set({ rank })} min={1} max={10_000_000} sufijo="#" />
            </Campo>
            <Campo etiqueta="Popularidad" htmlFor="tp-pop">
              <CampoNumero id="tp-pop" valor={f.popularidad} onChange={popularidad => set({ popularidad })} min={1} max={10_000_000} sufijo="#" />
            </Campo>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── 4. Personajes y episodios ───────────────────────────────────────────────

export function PasoContenido({ f, set, errores }: PasoProps) {
  return (
    <div className="space-y-8">
      <Seccion titulo="Personajes" descripcion="Hasta 60. Se muestran en el orden de esta lista.">
        <EditorPersonajes personajes={f.personajes} onChange={personajes => set({ personajes })} medio={f.medio} errores={errores} />
      </Seccion>
      {f.medio === "anime" && (
        <>
          {separador}
          <Seccion titulo="Episodios">
            <EditorEpisodios episodios={f.episodios} onChange={episodios => set({ episodios })} totalFicha={f.eps} onUsarComoTotal={eps => set({ eps })} />
          </Seccion>
          {separador}
          <Seccion titulo="Canciones" descripcion="Desde el detalle se pueden buscar en YouTube con un clic.">
            <div className="grid gap-6 lg:grid-cols-2">
              <Campo etiqueta="Openings">
                <ListaTextos valores={f.openings} onChange={openings => set({ openings })} placeholder="«Canción» por Artista" max={50} etiqueta="Opening" />
              </Campo>
              <Campo etiqueta="Endings">
                <ListaTextos valores={f.endings} onChange={endings => set({ endings })} placeholder="«Canción» por Artista" max={50} etiqueta="Ending" />
              </Campo>
            </div>
          </Seccion>
        </>
      )}
    </div>
  );
}

// ─── 5. Enlaces y relacionados ───────────────────────────────────────────────

export function PasoEnlaces({ f, set, errores }: PasoProps) {
  return (
    <div className="space-y-8">
      {f.medio === "anime" && (
        <>
          <Seccion titulo="Dónde verlo" descripcion="Pega el enlace y el nombre de la plataforma se completa solo.">
            <EditorEnlaces enlaces={f.streaming} onChange={streaming => set({ streaming })} sugerencias={SUGERENCIAS_STREAMING} prefijoError="streaming" errores={errores} textoAgregar="Añadir plataforma" />
          </Seccion>
          {separador}
        </>
      )}
      <Seccion titulo="Sitios y redes" descripcion={f.medio === "anime" ? "Sitio oficial, redes, wikis…" : "Sitio oficial, dónde leerlo, redes, wikis…"}>
        <EditorEnlaces enlaces={f.externales} onChange={externales => set({ externales })} sugerencias={SUGERENCIAS_EXTERNOS} prefijoError="externales" errores={errores} textoAgregar="Añadir enlace" />
      </Seccion>
      {separador}
      <Seccion titulo="Títulos relacionados" descripcion="Precuelas, secuelas, adaptaciones… del catálogo.">
        <BuscadorTitulos seleccion={f.relacionados} onChange={relacionados => set({ relacionados })} medioInicial={f.medio} etiqueta="Relacionados" />
      </Seccion>
      {separador}
      <Seccion titulo="Títulos similares" descripcion="Lo que le recomendarías a quien le guste este.">
        <BuscadorTitulos seleccion={f.similares} onChange={similares => set({ similares })} medioInicial={f.medio} etiqueta="Similares" />
      </Seccion>
    </div>
  );
}

// ─── 6. Seguimiento ──────────────────────────────────────────────────────────

export function PasoSeguimiento({ f, set, errores }: PasoProps) {
  const estados = f.medio === "anime" ? ESTADOS_ANIME : ESTADOS_MANGA;
  const total = totalDe(f);
  const unidad = f.medio === "anime" ? "episodios" : "capítulos";

  return (
    <div className="space-y-7">
      <Campo etiqueta="Estado">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Estado de seguimiento">
          {estados.map(e => (
            <Chip key={e.valor} rol="radio" activo={f.estado === e.valor} onClick={() => set({ estado: e.valor, ...(e.valor === "completado" && total ? { progreso: total } : {}) })}>
              {e.etiqueta}
            </Chip>
          ))}
        </div>
      </Campo>

      <Campo etiqueta="Progreso" htmlFor="tp-progreso" error={errores.progreso} ayuda={total ? `De ${total} ${unidad}.` : `Aún no pusiste el total de ${unidad} en la ficha técnica.`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="w-full sm:w-48">
            <CampoNumero id="tp-progreso" valor={f.progreso} onChange={progreso => set({ progreso })} max={total || 100000} sufijo={total ? `/ ${total}` : undefined} />
          </div>
          {total > 0 && (
            <div className="flex-1 h-2 rounded-full bg-[#16141e] overflow-hidden" aria-hidden="true">
              <div className="h-full bg-[#946ed9] transition-all" style={{ width: `${Math.min(100, ((f.progreso ?? 0) / total) * 100)}%` }} />
            </div>
          )}
        </div>
      </Campo>

      <Campo etiqueta="Tu puntuación" ayuda={f.puntuacion ? `${f.puntuacion} / 10 · toca la misma estrella para quitarla` : "Toca una estrella."}>
        <div className="flex gap-0.5" role="radiogroup" aria-label="Tu puntuación">
          {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={f.puntuacion === n}
              aria-label={`${n} de 10`}
              onClick={() => set({ puntuacion: f.puntuacion === n ? 0 : n })}
              className="w-8 h-9 flex items-center justify-center rounded-lg hover:bg-[#16141e]"
            >
              <Star className={`w-5 h-5 transition-colors ${n <= f.puntuacion ? "text-yellow-400 fill-yellow-400" : "text-[#3a3150]"}`} />
            </button>
          ))}
        </div>
      </Campo>

      <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#0d0b16] border border-[#2a2140]">
        <span className="flex items-center gap-3">
          <Heart className={`w-5 h-5 ${f.favorito ? "text-pink-400 fill-pink-400" : "text-[#8b82a8]"}`} />
          <span>
            <span className="block text-sm text-[#f0eefa]">Favorito</span>
            <span className="block text-xs text-[#8b82a8]">Lo destaca en tu lista de títulos propios.</span>
          </span>
        </span>
        <Interruptor activo={f.favorito} onChange={favorito => set({ favorito })} etiqueta="Marcar como favorito" />
      </div>

      <Campo etiqueta="Notas" htmlFor="tp-notas" opcional error={errores.notas} contador={{ actual: f.notas.length, max: 2000 }}>
        <textarea id="tp-notas" value={f.notas} onChange={e => set({ notas: e.target.value })} rows={4} placeholder="Solo las ves tú." className={claseArea(Boolean(errores.notas))} />
      </Campo>
    </div>
  );
}
