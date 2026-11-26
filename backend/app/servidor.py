"""Aplicación pública: la PWA y la API en una sola URL (Fase 6, D-30).

En desarrollo, Vite sirve la PWA y reenvía ``/api/*`` a api-core quitando el prefijo. En la
nube no hay Vite: este módulo hace lo mismo en un solo servicio de Cloud Run. Monta api-core
(``app.main:app``, sin cambios) bajo ``/api`` y sirve los archivos de ``frontend/dist``. Así
el frontend no cambia entre local y nube, no hace falta CORS y hay una sola liga que compartir.

Caché (lo que hace que una versión nueva llegue a quien ya abrió la app):

- ``index.html``, ``sw.js``, ``registerSW.js`` y el manifiesto: ``no-cache``. El navegador
  pregunta siempre si cambiaron; si no, el servidor responde 304 sin reenviarlos. Sin esto, el
  service worker viejo seguiría sirviendo la versión anterior.
- ``assets/*``: un año e ``immutable``. Vite pone el hash del contenido en el nombre, así que
  un archivo nuevo siempre tiene otro nombre.
- Cualquier otra ruta sin archivo (``/planear``, ``/ruta/1``…) devuelve ``index.html``: es
  una SPA y el ruteo lo hace React Router.

Uso: ``uvicorn app.servidor:publica`` (el Dockerfile lo hace con el puerto de Cloud Run).
"""

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse

from app.config import obtener_configuracion
from app.main import app as api

SIN_CACHE = "no-cache"
INMUTABLE = "public, max-age=31536000, immutable"
UNA_HORA = "public, max-age=3600"

# Archivos que deciden qué versión de la app corre: el navegador debe revalidarlos siempre.
_REVALIDAR = {"index.html", "sw.js", "registerSW.js", "manifest.webmanifest"}


def _cache_para(relativa: str) -> str:
    if relativa in _REVALIDAR:
        return SIN_CACHE
    if relativa.startswith("assets/"):
        return INMUTABLE
    return UNA_HORA


def crear_publica(dist: Path) -> FastAPI:
    """Aplicación pública sobre una carpeta de PWA compilada (inyectable en pruebas)."""
    # Sin documentación propia: la de la API queda en /api/docs.
    publica = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    publica.mount("/api", api)
    raiz = dist.resolve()

    @publica.get("/{ruta:path}", include_in_schema=False)
    def pwa(ruta: str) -> FileResponse:
        archivo = (raiz / ruta).resolve()
        # Sólo archivos dentro de dist/: "/../../.env" no debe salir del directorio.
        if ruta and archivo.is_relative_to(raiz) and archivo.is_file():
            relativa = archivo.relative_to(raiz).as_posix()
            return FileResponse(archivo, headers={"Cache-Control": _cache_para(relativa)})
        # Un archivo con extensión que no existe (p. ej. un asset viejo) es un 404 de verdad;
        # devolver index.html ahí haría que el navegador lo interprete como JavaScript.
        if "." in Path(ruta).name:
            raise HTTPException(status_code=404)
        indice = raiz / "index.html"
        if not indice.is_file():
            raise HTTPException(status_code=503, detail="La PWA no está compilada (npm run build).")
        return FileResponse(indice, headers={"Cache-Control": SIN_CACHE})

    # Comprime HTML, JS y CSS de la PWA. Las respuestas de la API ya salen comprimidas por su
    # propio GZipMiddleware (app.main) y este no las vuelve a comprimir: Starlette respeta el
    # Content-Encoding que ya trae una respuesta (lo comprueba una prueba).
    publica.add_middleware(GZipMiddleware, minimum_size=1024)
    return publica


publica = crear_publica(obtener_configuracion().pwa_dist)
