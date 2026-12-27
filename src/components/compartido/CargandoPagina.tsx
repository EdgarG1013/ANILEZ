// Indicador mientras se descarga el código de una página (rutas con React.lazy)
export default function CargandoPagina({ pantallaCompleta = false }: { pantallaCompleta?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${pantallaCompleta ? "min-h-screen bg-[#0a0910]" : "min-h-[60vh]"} flex items-center justify-center`}
    >
      <div className="w-10 h-10 border-2 border-[#946ed9] border-t-transparent rounded-full animate-spin" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
