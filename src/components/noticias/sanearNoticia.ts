import DOMPurify from "dompurify";

// ─── Saneo del HTML de una noticia ───────────────────────────────────────────
// El cuerpo viene de MyAnimeList (vía Tenrai) como HTML: se limpia con DOMPurify antes de
// insertarlo. Además:
//   - los enlaces a fichas de anime/manga de MAL pasan a nuestras fichas del panel;
//   - el resto de enlaces se abre en otra pestaña, sin referrer;
//   - solo se permiten iframes de YouTube (los promos), aislados con sandbox.
// La portada de la noticia es la primera imagen del cuerpo (la del listado suele ser otra
// imagen del mismo anuncio y se vería repetida). Por eso se informa si el cuerpo trae alguna.

const FICHA_MAL = /^https?:\/\/(?:www\.)?myanimelist\.net\/(anime|manga)\/(\d+)(?:[/?#]|$)/i;
const EMBED_YOUTUBE = /^https:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]+/i;

let configurado = false;

function configurar() {
  if (configurado) return;
  configurado = true;

  DOMPurify.addHook("afterSanitizeAttributes", nodo => {
    if (nodo.tagName === "A") {
      const href = nodo.getAttribute("href") ?? "";
      const ficha = href.match(FICHA_MAL);
      if (ficha) {
        nodo.setAttribute("href", `/panel/${ficha[1].toLowerCase()}/${ficha[2]}`);
        nodo.setAttribute("data-interno", "");
        nodo.removeAttribute("target");
      } else {
        nodo.setAttribute("target", "_blank");
        nodo.setAttribute("rel", "noopener noreferrer nofollow");
      }
    }
    if (nodo.tagName === "IMG") {
      nodo.setAttribute("loading", "lazy");
      nodo.removeAttribute("width");
      nodo.removeAttribute("height");
    }
    if (nodo.tagName === "IFRAME") {
      nodo.setAttribute("loading", "lazy");
      nodo.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
      nodo.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      nodo.setAttribute("allowfullscreen", "");
      nodo.removeAttribute("width");
      nodo.removeAttribute("height");
    }
  });
}

export function sanearNoticia(html: string): { html: string; tieneImagen: boolean } {
  configurar();
  const fragmento = DOMPurify.sanitize(html, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["target", "allow", "allowfullscreen", "data-interno"],
    FORBID_ATTR: ["style", "class", "id"],
    FORBID_TAGS: ["style", "form", "input", "button"],
    RETURN_DOM_FRAGMENT: true,
  });

  // Iframes que no sean embeds de YouTube, fuera
  fragmento.querySelectorAll("iframe").forEach(n => {
    if (!EMBED_YOUTUBE.test(n.getAttribute("src") ?? "")) n.remove();
  });

  // La primera imagen hace de portada: se carga de inmediato; el resto, al acercarse
  const portada = fragmento.querySelector("img");
  portada?.setAttribute("loading", "eager");
  portada?.setAttribute("fetchpriority", "high");

  const contenedor = document.createElement("div");
  contenedor.appendChild(fragmento);
  // MAL suele abrir el primer párrafo con un <br> después de la imagen
  contenedor.querySelectorAll("div:empty, p:empty").forEach(n => n.remove());
  contenedor.querySelectorAll("figure + p, div + p").forEach(p => {
    if (p.firstChild?.nodeName === "BR") p.firstChild.remove();
  });
  return { html: contenedor.innerHTML, tieneImagen: Boolean(contenedor.querySelector("img")) };
}
