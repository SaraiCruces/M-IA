# M-IA en un solo contenedor para Cloud Run (Fase 6, D-30): la PWA compilada y api-core.
#
# Se construye en la nube con `gcloud run deploy --source .` (ver infra/desplegar.ps1): la
# laptop de desarrollo no necesita construir la imagen. La estructura del repositorio se
# conserva dentro de /srv porque la API lee data/demo/ con rutas relativas al repositorio.

# ---------------------------------------------------------------- 1. PWA
FROM node:26-slim AS pwa
WORKDIR /srv/frontend
# Primero sólo las dependencias: si no cambian, Cloud Build reutiliza esta capa.
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------------------------------------------------------------- 2. API + PWA
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    RA_PWA_DIST=/srv/frontend/dist
WORKDIR /srv/backend

# Dependencias leídas del pyproject.toml en su propia capa (cambian poco).
COPY backend/pyproject.toml ./
RUN python -c "import tomllib; print('\n'.join(tomllib.load(open('pyproject.toml', 'rb'))['project']['dependencies']))" > /tmp/requisitos.txt \
    && pip install -r /tmp/requisitos.txt

COPY backend/ ./
# Instalación editable sin dependencias: registra la versión del paquete (la lee /salud) y
# deja el código en /srv/backend, donde las rutas a ../data/demo siguen siendo válidas.
RUN pip install --no-deps -e .
COPY data/demo/ /srv/data/demo/
COPY --from=pwa /srv/frontend/dist/ /srv/frontend/dist/

# Sin privilegios de root dentro del contenedor.
RUN useradd --create-home --uid 10001 mia && mkdir -p /srv/backend/almacen_local \
    && chown -R mia /srv/backend/almacen_local
USER mia

# Cloud Run indica el puerto en $PORT. Un solo proceso: el grafo y las cachés viven en memoria
# (D-31). --proxy-headers: Cloud Run termina HTTPS delante del contenedor.
CMD ["sh", "-c", "exec uvicorn app.servidor:publica --host 0.0.0.0 --port ${PORT:-8080} --proxy-headers --forwarded-allow-ips='*'"]
