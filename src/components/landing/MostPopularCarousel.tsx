import React, { useState, useCallback, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowRight, TrendingUp } from "lucide-react";
import type { PopularItem } from "../../api/catalogoService";

interface MostPopularCarouselProps {
  items: PopularItem[];
  /** Título de la sección (Anime / Manga) */
  title: string;
  /** Etiqueta del enlace "Ver todo" */
  viewAllLabel?: string;
  /** Ruta base para los enlaces de detalle */
  basePath: string;
  /** Si es true, invierte el orden de las columnas en desktop: poster → sinopsis → título */
  reverse?: boolean;
}

function truncateSynopsis(text: string | null, maxWords: number = 100): string {
  if (!text) return "";
  const words = text.split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(" ") + "...";
}

// ─── Móvil y tablet (<1024px): carrusel deslizable ────────────────────────────
// En pantallas chicas el layout de escritorio apilado (póster a ancho completo + texto
// debajo) ocupaba más de una pantalla por título. Aquí cada título es una tarjeta con
// el póster de fondo y la información encima; se desliza con el dedo (scroll-snap nativo,
// sin JS para el gesto) y la tarjeta siguiente asoma para indicar que hay más.

function formatoConteo(item: PopularItem): string | null {
  if (!item.count) return null;
  return `${item.count} ${item.countLabel}${item.count !== 1 ? "s" : ""}`;
}

function CarruselMovil({ items, titulo }: { items: PopularItem[]; titulo: string }) {
  const pistaRef = useRef<HTMLOListElement>(null);
  const [activo, setActivo] = useState(0);

  // Índice de la tarjeta alineada al inicio, según la posición de scroll
  useEffect(() => {
    const pista = pistaRef.current;
    if (!pista) return;
    let frame = 0;
    const alDesplazar = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // La pista es `relative`, así que offsetLeft de cada tarjeta se mide desde ella
        const tarjetas = Array.from(pista.children) as HTMLElement[];
        const inicio = pista.scrollLeft + parseFloat(getComputedStyle(pista).paddingLeft);
        const distancia = (t: HTMLElement) => Math.abs(t.offsetLeft - inicio);
        let mejor = 0;
        tarjetas.forEach((t, i) => {
          if (distancia(t) < distancia(tarjetas[mejor])) mejor = i;
        });
        // Al llegar al final, la última tarjeta puede no alinearse al inicio: marcarla igual
        if (inicio + pista.clientWidth >= pista.scrollWidth - 4) mejor = tarjetas.length - 1;
        setActivo(mejor);
      });
    };
    pista.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      pista.removeEventListener("scroll", alDesplazar);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Desplaza solo la pista (scrollIntoView también podía mover la página en vertical)
  const irA = (indice: number) => {
    const pista = pistaRef.current;
    const tarjeta = pista?.children[indice] as HTMLElement | undefined;
    if (!pista || !tarjeta) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pista.scrollTo({
      left: tarjeta.offsetLeft - parseFloat(getComputedStyle(pista).paddingLeft),
      behavior: reducir ? "auto" : "smooth",
    });
  };

  const total = items.length;

  return (
    <div className="lg:hidden">
      <ol
        ref={pistaRef}
        aria-label={titulo}
        className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory sin-scrollbar -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 pb-1"
      >
        {items.map((item, i) => {
          const conteo = formatoConteo(item);
          return (
            <li
              key={item.id}
              className="snap-start shrink-0 w-[82%] sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)]"
              aria-label={`${i + 1} de ${total}: ${item.title}`}
            >
              <Link
                to={`${item.medio}/${item.id}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-[#2a2140] bg-[#110f1a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#946ed9]"
              >
                <img
                  src={item.img}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
                {/* Velo inferior: hace legible el texto sobre cualquier póster */}
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, #0a0910 0%, rgba(10,9,16,0.96) 34%, rgba(10,9,16,0.72) 56%, rgba(10,9,16,0) 80%)",
                  }}
                />

                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 sm:p-5">
                  <span
                    className="text-[#946ed9] font-bold leading-none"
                    style={{ fontFamily: "'Oxanium', sans-serif", fontSize: "2.5rem", letterSpacing: "-0.02em" }}
                  >
                    #{i + 1}
                  </span>

                  <h3
                    className="text-[#f0eefa] uppercase line-clamp-2 transition-colors group-hover:text-[#b08ee8]"
                    style={{ fontFamily: "'Oxanium', sans-serif", fontSize: "1.375rem", lineHeight: 1.05, textWrap: "balance" }}
                  >
                    {item.title}
                  </h3>

                  {(item.year || conteo) && (
                    <p className="flex items-center gap-2 text-[0.8125rem] text-[#c4bbd8]">
                      {item.year && <span>{item.year}</span>}
                      {item.year && conteo && <span aria-hidden className="h-3 w-px bg-[#c4bbd8]/40" />}
                      {conteo && <span>{conteo}</span>}
                    </p>
                  )}

                  {item.synopsis && (
                    <p className="text-[0.8125rem] leading-relaxed text-[#b3aacb] line-clamp-3 md:hidden">
                      {item.synopsis}
                    </p>
                  )}

                  {item.genres.length > 0 && (
                    <ul className="mt-1 flex flex-wrap gap-1.5 max-h-[1.75rem] overflow-hidden" aria-label="Géneros">
                      {item.genres.slice(0, 3).map(genero => (
                        <li
                          key={genero}
                          className="whitespace-nowrap rounded-full border border-[#2a2140] bg-[#0a0910]/70 px-2.5 py-0.5 text-[0.75rem] text-[#c4bbd8]"
                        >
                          {genero}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ol>

      {/* Posición + navegación: los puntos también se pueden tocar */}
      <div className="mt-3 flex items-center justify-between">
        <div className="-ml-4 flex items-center" role="group" aria-label={`Posición en ${titulo}`}>
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => irA(i)}
              aria-label={`Ir al #${i + 1}: ${item.title}`}
              aria-current={i === activo ? "true" : undefined}
              className="group flex h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#946ed9]"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ease-out ${
                  i === activo ? "w-6 bg-[#946ed9]" : "w-1.5 bg-[#3a3058] group-hover:bg-[#8b82a8]"
                }`}
              />
            </button>
          ))}
        </div>

        <div className="hidden sm:flex gap-2">
          <button
            type="button"
            onClick={() => irA(Math.max(0, activo - 1))}
            disabled={activo === 0}
            aria-label="Anterior"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2a2140] text-[#8b82a8] transition-colors hover:border-[#946ed9]/50 hover:bg-[#16141e] hover:text-[#f0eefa] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#946ed9]"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => irA(Math.min(total - 1, activo + 1))}
            disabled={activo === total - 1}
            aria-label="Siguiente"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2a2140] text-[#8b82a8] transition-colors hover:border-[#946ed9]/50 hover:bg-[#16141e] hover:text-[#f0eefa] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#946ed9]"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function MostPopularCarousel({ items, title, viewAllLabel = "Ver todo", basePath, reverse = false }: MostPopularCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayIndex, setDisplayIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [fadeState, setFadeState] = useState<"visible" | "fading-out" | "fading-in">("visible");

  const carouselItems = items.slice(0, 5);

  const goTo = useCallback(
    (index: number) => {
      if (isTransitioning) return;
      setIsTransitioning(true);
      setFadeState("fading-out");
      setCurrentIndex(index);
    },
    [isTransitioning],
  );

  // Cuando termina el fade-out, se cambia el contenido y se hace fade-in
  useEffect(() => {
    if (fadeState === "fading-out") {
      const timer = setTimeout(() => {
        setDisplayIndex(currentIndex);
        setFadeState("fading-in");
      }, 250);
      return () => clearTimeout(timer);
    }

    if (fadeState === "fading-in") {
      const timer = setTimeout(() => {
        setFadeState("visible");
        setIsTransitioning(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [fadeState, currentIndex]);

  const goPrev = useCallback(() => {
    goTo(currentIndex === 0 ? carouselItems.length - 1 : currentIndex - 1);
  }, [currentIndex, carouselItems.length, goTo]);

  const goNext = useCallback(() => {
    goTo(currentIndex === carouselItems.length - 1 ? 0 : currentIndex + 1);
  }, [currentIndex, carouselItems.length, goTo]);

  if (carouselItems.length === 0) return null;

  // displayIndex solo cambia a mitad de la transición
  const item = carouselItems[displayIndex];

  const contentStyle: React.CSSProperties = {
    transition: "opacity 0.25s ease, transform 0.3s ease",
    opacity: fadeState === "fading-out" ? 0 : 1,
    transform: fadeState === "fading-out" ? "translateX(-12px)" : "translateX(0)",
  };

  const navButtons = (
    <>
      <button
        onClick={goPrev}
        disabled={isTransitioning}
        aria-label="Anterior"
        className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#2a2140] text-[#8b82a8] hover:border-[#946ed9]/50 hover:bg-[#16141e] hover:text-[#f0eefa] transition-colors disabled:opacity-40"
      >
        <ChevronLeft size={16} />
      </button>
      <button
        onClick={goNext}
        disabled={isTransitioning}
        aria-label="Siguiente"
        className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#2a2140] text-[#8b82a8] hover:border-[#946ed9]/50 hover:bg-[#16141e] hover:text-[#f0eefa] transition-colors disabled:opacity-40"
      >
        <ChevronRight size={16} />
      </button>
    </>
  );

  return (
    <section className="mb-12">
      {/* Encabezado de la sección */}
      <div className="flex items-center justify-between mb-4 lg:mb-6">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#946ed9]/15">
            <TrendingUp size={14} className="text-[#946ed9]" />
          </div>
          <h2 className="text-[#f0eefa] text-[1.5rem] font-semibold" style={{ fontFamily: "'Oxanium', sans-serif" }}>
            {title}
          </h2>
        </div>
        <Link
          to={basePath}
          className="-my-2 flex items-center gap-1 py-2 text-sm text-[#946ed9] transition-all hover:gap-2 hover:text-[#b08ee8]"
        >
          {viewAllLabel} <ArrowRight size={14} />
        </Link>
      </div>

      {/* ── Desktop: grid de 3 columnas (visible ≥1024px) ── */}
      <div
        className="hidden lg:grid"
        style={{
          gridTemplateColumns: reverse ? "300px 1fr 360px" : "360px 1fr 300px",
          gap: "32px",
        }}
      >
        {/* Columna Título + Meta / Flechas de navegación */}
        <div
          className="flex flex-col justify-between"
          style={{ minHeight: "460px", order: reverse ? 3 : 1 }}
        >
          <div style={contentStyle}>
            <Link to={`${item.medio}/${item.id}`}>
              <h3
                className="text-[#f0eefa] uppercase cursor-pointer transition-colors hover:text-[#946ed9]"
                style={{
                  fontFamily: "'Oxanium', sans-serif",
                  fontSize: "clamp(3rem, 3vw, 2.6rem)",
                  lineHeight: "0.8",
                  letterSpacing: "-0.01em",
                  margin: "0 0 14px 0",
                }}
              >
                {item.title}
              </h3>
            </Link>

            <div
              className="text-[#8b82a8] flex items-center gap-2.5"
              style={{ fontSize: "0.875rem" }}
            >
              {item.year && <span>{item.year}</span>}
              {item.year && item.count && (
                <span className="w-px h-3.5 bg-[#8b82a8] opacity-40 inline-block" />
              )}
              {item.count && (
                <span>
                  {item.count} {item.countLabel}
                  {item.count !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          {/* Flechas — fuera de contentStyle para que no parpadeen */}
          <div className="flex gap-2.5">{navButtons}</div>
        </div>

        {/* Columna Sinopsis + Géneros / Ranking */}
        <div
          className="flex flex-col justify-between"
          style={{ minHeight: "460px", order: 2 }}
        >
          <div style={contentStyle}>
            <p
              className="text-[#8b82a8] mb-6"
              style={{ fontSize: "0.85rem", lineHeight: "1.8" }}
            >
              {truncateSynopsis(item.synopsis)}
            </p>

            {item.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {item.genres.slice(0, 6).map(genre => (
                  <span
                    key={genre}
                    className="text-[#f0eefa] whitespace-nowrap"
                    style={{
                      padding: "5px 16px",
                      borderRadius: "20px",
                      border: "1px solid #2a2140",
                      fontSize: "0.8rem",
                      fontWeight: 500,
                    }}
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Ranking */}
          <div
            className="text-[#946ed9] self-end"
            style={{
              fontFamily: "'Oxanium', sans-serif",
              fontSize: "3rem",
              lineHeight: 1,
              letterSpacing: "0.02em",
              ...contentStyle,
            }}
          >
            #{displayIndex + 1}
          </div>
        </div>

        {/* Columna Poster */}
        <div style={{ height: "100%", order: reverse ? 1 : 3, ...contentStyle }}>
          <Link
            to={`${item.medio}/${item.id}`}
            className="block h-full overflow-hidden rounded-2xl"
            style={{ boxShadow: "0 8px 32px rgba(0, 0, 0, 0.35)" }}
          >
            <img
              src={item.img}
              alt={item.title}
              className="w-full h-full"
              loading="eager"
            />
          </Link>
        </div>
      </div>

      {/* ── Móvil / tablet (visible <1024px) ── */}
      <CarruselMovil items={carouselItems} titulo={title} />
    </section>
  );
}

export default React.memo(MostPopularCarousel);