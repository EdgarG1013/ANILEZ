import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { useMarcarLeidas, useNotificaciones } from "../../api/consultasNoticias";
import { useAuth } from "../../store/auth";
import { fechaRelativa } from "./fecha";

// ─── Campana de notificaciones del panel ─────────────────────────────────────
// Noticias nuevas de los títulos de la biblioteca. Las crea una tarea en la API cada hora;
// aquí se consultan cada 5 minutos y al volver a la pestaña.

export default function CampanaNotificaciones() {
  const { usuario } = useAuth();
  const { data } = useNotificaciones(Boolean(usuario));
  const marcar = useMarcarLeidas();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const noLeidas = data?.noLeidas ?? 0;
  const items = data?.items ?? [];

  // Cerrar al hacer clic fuera o con Escape
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  function abrirNoticia(id: string, leida: boolean, noticiaId: number) {
    if (!leida) marcar.mutate(id);
    setAbierto(false);
    navigate(`/panel/noticias/${noticiaId}`);
  }

  return (
    <div className="relative" ref={caja}>
      <button
        onClick={() => setAbierto(o => !o)}
        aria-label={noLeidas > 0 ? `Notificaciones (${noLeidas} sin leer)` : "Notificaciones"}
        aria-expanded={abierto}
        aria-haspopup="true"
        className="relative w-10 h-10 flex items-center justify-center rounded-xl border border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa] hover:border-[#946ed9]/50 transition-colors"
      >
        <Bell className="w-4 h-4" />
        {noLeidas > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#946ed9] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
            {noLeidas > 99 ? "99+" : noLeidas}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 bg-[#110f1a] border border-[#2a2140] rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#2a2140]">
            <p className="text-sm font-semibold" style={{ fontFamily: "'Oxanium', sans-serif" }}>Notificaciones</p>
            {noLeidas > 0 && (
              <button
                onClick={() => marcar.mutate("todas")}
                className="flex items-center gap-1.5 text-xs text-[#946ed9] hover:text-[#b08ee8] transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Marcar todas como leídas
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Bell className="w-6 h-6 text-[#4a4360] mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm text-[#f0eefa]">No tienes notificaciones</p>
              <p className="text-xs text-[#8b82a8] mt-1 max-w-[260px] mx-auto">
                Te avisaremos cuando salgan noticias de los títulos de tu biblioteca.
              </p>
            </div>
          ) : (
            <ul className="max-h-[min(420px,60dvh)] overflow-y-auto divide-y divide-[#2a2140]">
              {items.map(n => (
                <li key={n.id}>
                  <button
                    onClick={() => abrirNoticia(n.id, n.leida, n.noticia.id)}
                    className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-[#16141e] transition-colors ${n.leida ? "" : "bg-[#946ed9]/[0.06]"}`}
                  >
                    {n.noticia.img ? (
                      <img src={n.noticia.img} alt="" loading="lazy" className="w-12 h-12 rounded-lg object-cover bg-[#1c1928] shrink-0" />
                    ) : (
                      <span className="w-12 h-12 rounded-lg bg-[#1c1928] shrink-0" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#946ed9] truncate">
                        {n.titulos.join(" · ") || "Tu biblioteca"}
                      </span>
                      <span lang="en" className={`block text-sm leading-snug line-clamp-2 mt-0.5 ${n.leida ? "text-[#c4bbd8]" : "text-[#f0eefa] font-medium"}`}>
                        {n.noticia.titulo}
                      </span>
                      <span className="block text-xs text-[#8b82a8] mt-1">{fechaRelativa(n.noticia.publicadaEn)}</span>
                    </span>
                    {!n.leida && <span className="w-2 h-2 rounded-full bg-[#946ed9] mt-2 shrink-0" aria-label="Sin leer" />}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-[#2a2140] text-xs">
            <Link to="/panel/noticias?filtro=biblioteca" onClick={() => setAbierto(false)} className="text-[#946ed9] hover:text-[#b08ee8]">
              Ver noticias de mi biblioteca
            </Link>
            <Link
              to="/panel/configuracion#notificaciones"
              onClick={() => setAbierto(false)}
              className="flex items-center gap-1 text-[#8b82a8] hover:text-[#f0eefa]"
              aria-label="Configurar notificaciones"
            >
              <Settings className="w-3.5 h-3.5" /> Ajustes
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
