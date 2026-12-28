import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../store/auth";
import { intercambiarCodigoOAuth } from "../../api/authService";
import { extraerMensajeError } from "../../api/errores";

// El backend redirige aquí con el resultado en el fragmento de la URL
// (#codigo=... o #error=...). El fragmento no se envía a ningún servidor ni viaja en el
// Referer, y el código solo vale 60 s: se canjea por el token de sesión con una petición POST.
function leerFragmento(): { codigo: string | null; error: string | null } {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return { codigo: params.get("codigo"), error: params.get("error") };
}

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const { cargarPerfil } = useAuth();
  const [{ codigo, error: errorProveedor }] = useState(leerFragmento);
  const [error, setError] = useState<string | null>(
    errorProveedor ?? (codigo ? null : "No se recibió el código de inicio de sesión."),
  );
  const iniciado = useRef(false);

  useEffect(() => {
    // Quitar el código de la barra de direcciones y del historial cuanto antes
    window.history.replaceState(null, "", window.location.pathname);

    if (!codigo || iniciado.current) return;
    iniciado.current = true;

    intercambiarCodigoOAuth(codigo)
      .then(() => cargarPerfil())
      .then(() => navigate("/panel", { replace: true }))
      .catch((err: unknown) => {
        setError(extraerMensajeError(err, "No se pudo completar el inicio de sesión."));
      });
  }, [codigo, cargarPerfil, navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0910] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center">
            <span className="text-2xl">✕</span>
          </div>
          <h1
            className="text-xl font-extrabold text-[#f0eefa]"
            style={{ fontFamily: "'Oxanium', sans-serif" }}
          >
            Error de autenticación
          </h1>
          <p className="text-sm text-[#8b82a8] max-w-sm">
            {error} Intenta de nuevo desde la página de login.
          </p>
          <button
            onClick={() => navigate("/iniciar-sesion", { replace: true })}
            className="mt-2 h-10 px-6 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)" }}
          >
            Volver al login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0910] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-[#946ed9] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#8b82a8]">Iniciando sesión…</p>
      </div>
    </div>
  );
}
