"""Configuración de api-core a partir de variables de entorno.

`RA_MODO` selecciona la familia de adaptadores (decisión D-10):
- ``local``: implementaciones simuladas y deterministas, sin cuenta de Google Cloud.
- ``gcp``: servicios reales (Cloud Storage, Vision, Gemini, Speech-to-Text, Pub/Sub...).

Se tipa como ``Literal`` a propósito: un valor mal escrito (p. ej. ``RA_MODO=GCP ``)
debe detener el arranque. Caer en silencio a ``local`` en producción haría que el
sistema respondiera con estados de equipos simulados, que es justo el tipo de error
que la plataforma no puede permitirse.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# .env vive en la raíz del repositorio (lo comparte docker compose).
_RAIZ_REPO = Path(__file__).resolve().parents[2]


class Configuracion(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="RA_",
        env_file=_RAIZ_REPO / ".env",
        env_file_encoding="utf-8",
        extra="ignore",  # .env también trae variables de Postgres para docker compose
    )

    modo: Literal["local", "gcp"] = "local"
    # D-32: la Fase 6B enciende los servicios reales por puerto, no todos a la vez. Sin
    # valor, la voz sigue a `modo`; con RA_MODO_VOZ=gcp usa Speech-to-Text y Gemini aunque el
    # resto (fotos, eventos) siga simulado.
    modo_voz: Literal["local", "gcp"] | None = None
    # Proyecto de Google Cloud para las APIs reales. Cloud Run no lo expone como variable,
    # así que se pasa explícito (lo pone infra/desplegar.ps1).
    gcp_proyecto: str | None = None
    # Chirp 3 con es-MX está en la multirregión `us`, no en Querétaro (verificado el
    # 2026-11-26 con la locations API). Sólo viaja el audio, nunca el perfil.
    voz_ubicacion: str = "us"
    # Modelo de Gemini del intérprete. Flash-Lite responde en ~0.8 s; Flash tardó ~12 s en la
    # misma prueba. Es variable porque Google retira modelos (2.5 Flash ya no existe).
    gemini_modelo: str = "gemini-3.5-flash-lite"
    # Intérprete con la voz real. Gemini en Vertex AI exige una cuenta de facturación de pago
    # (con la prueba gratuita responde 403 "Access requires an eligible paid billing account",
    # verificado el 2026-11-26); mientras tanto la voz real usa Chirp 3 + reglas. Sin valor:
    # reglas en local y Gemini con la voz real.
    interprete_voz: Literal["reglas", "gemini"] | None = None
    gemini_ubicacion: str = "global"
    bd_url: str | None = None
    # Firma de los tokens de identidad local (D-23) y de las URL de subida locales.
    # En la nube vive en Secret Manager. Sin él, los endpoints con identidad fallan (no se
    # inventa un secreto por defecto: un secreto conocido permitiría falsificar tokens).
    jwt_secreto: str | None = None

    @field_validator("jwt_secreto")
    @classmethod
    def _secreto_largo(cls, v: str | None) -> str | None:
        # RFC 7518 §3.2: la llave de HS256 debe tener al menos 256 bits.
        if v is not None and len(v) < 32:
            raise ValueError("RA_JWT_SECRETO debe tener al menos 32 caracteres.")
        return v

    @property
    def voz(self) -> Literal["local", "gcp"]:
        """Familia de adaptadores de voz efectiva (D-32)."""
        return self.modo_voz or self.modo

    @property
    def interprete(self) -> Literal["reglas", "gemini"]:
        """Intérprete efectivo: las reglas en local; con la voz real, Gemini salvo que se pida."""
        if self.voz == "local":
            return "reglas"
        return self.interprete_voz or "gemini"

    @model_validator(mode="after")
    def _proyecto_para_gcp(self):
        # Mejor detener el arranque que descubrir en la primera consulta que falta el proyecto.
        if "gcp" in (self.modo, self.voz) and not self.gcp_proyecto:
            raise ValueError("Con adaptadores gcp hace falta RA_GCP_PROYECTO.")
        return self

    # Frase que "oye" el transcriptor simulado cuando el audio no es uno de demostración
    # (RA_MODO=local, F5-2): permite probar la voz con el micrófono sin Speech-to-Text.
    voz_frase_demo: str = "Quiero ir de Tasqueña al Museo de la Ciudad de México sin transbordos"

    # Bus en proceso síncrono: cada evento se procesa dentro de la petición que lo publica.
    # En Cloud Run (6A) es obligatorio: la CPU sólo se asigna mientras se atiende una petición,
    # y el hilo de fondo del bus asíncrono quedaba sin CPU, así que un reporte validado no
    # cambiaba el estado del equipo (lo detectó la e2e del flujo 2 contra la nube). Cuesta unos
    # cientos de ms en POST /reportes. Con Pub/Sub (6B-4) cada evento llega como su propia
    # petición y deja de hacer falta.
    bus_sincrono: bool = False

    # Carpeta del AlmacenEvidencias local (ignorada por git: puede contener fotos con rostros).
    almacen_local: Path = _RAIZ_REPO / "backend" / "almacen_local"

    # PWA compilada (`npm run build`) que sirve app/servidor.py junto con la API (D-30). En el
    # contenedor la copia el Dockerfile; en local basta con compilar el frontend.
    pwa_dist: Path = _RAIZ_REPO / "frontend" / "dist"


@lru_cache
def obtener_configuracion() -> Configuracion:
    """Configuración única por proceso.

    Se inyecta con ``Depends`` para poder sustituirla en pruebas.
    """
    return Configuracion()
