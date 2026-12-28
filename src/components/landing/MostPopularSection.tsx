import MostPopularCarousel from "./MostPopularCarousel";
import { useTopAnime, useTopManga } from "../../api/consultas";

// ─── Sección: Más populares (anime y manga) ──────────────────────

export default function MostPopularSection() {

  const topAnime = useTopAnime();
  const topManga = useTopManga();
  const animes = topAnime.data ?? [];
  const mangas = topManga.data ?? [];
  const cargando = topAnime.isLoading || topManga.isLoading;

  if (cargando) {
    return (
      <section className="mb-14" aria-label="Más populares">
        <div className="space-y-12">
          {[0, 1].map(i => (
            <div key={i}>
              <div className="mb-4 h-8 w-40 rounded-lg bg-[#16141e] animate-pulse" />
              {/* Móvil/tablet: misma silueta que las tarjetas del carrusel */}
              <div className="flex gap-4 overflow-hidden lg:hidden">
                {[0, 1, 2].map(j => (
                  <div
                    key={j}
                    className="aspect-[3/4] shrink-0 w-[82%] sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] rounded-2xl bg-[#16141e] animate-pulse"
                  />
                ))}
              </div>
              <div className="hidden lg:block h-[460px] rounded-2xl bg-[#16141e] animate-pulse" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Más populares">
      <MostPopularCarousel
        title="Top Anime"
        viewAllLabel="Ver todo"
        basePath="/explorar?type=popular"
        items={animes}
      />
      <MostPopularCarousel
        title="Top Manga"
        viewAllLabel="Ver todo"
        basePath="/explorar?type=popular&medio=manga"
        items={mangas}
        reverse
      />
    </section>
  );
}
