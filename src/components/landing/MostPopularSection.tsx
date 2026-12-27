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
        <div className="space-y-6">
          {[0, 1].map(i => (
            <div key={i} className="h-[280px] lg:h-[460px] rounded-2xl bg-[#16141e] animate-pulse" />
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
