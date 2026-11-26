"""InterpreteLenguaje real: Gemini con salida estructurada (Fase 6B-1, 04 §7.6, D-24).

Recibe **sólo el texto** de la petición (regla 6: el perfil nunca llega aquí) y devuelve la
misma ``Intencion`` que el intérprete por reglas. Gemini entiende formas que las reglas no
cubren ("me urge llegar a CU, salgo de Taxqueña", "nada de escaleras ni transbordos").

Salvaguardas, porque un modelo puede equivocarse o no responder:

1. **Respaldo con reglas.** Si Gemini falla, tarda más de lo permitido o devuelve algo que no
   cumple el esquema, se usa ``InterpreteReglas``: la voz nunca se queda sin respuesta.
2. **Lugares anclados al texto.** Cada lugar que devuelve Gemini debe compartir al menos una
   palabra con lo que dijo la persona (sin acentos; "Taxqueña" ~ "Tasqueña" cuenta por la
   corrección de abajo). Si no, se descarta la respuesta y se usan las reglas: el modelo no
   puede inventar un origen o destino.
3. **Lugar suelto literal.** Las respuestas a una aclaración ("la del Metrobús") se copian
   tal cual: el resolvedor saca de ese texto la pista de sistema.

Temperatura 0: misma frase, misma interpretación (reproducible en la demostración).
"""

import json
import logging

from app.adaptadores.local.interprete import InterpreteReglas
from app.dominio.voz import Intencion, Restricciones, normalizar

log = logging.getLogger(__name__)

TIEMPO_MAXIMO_MS = 6_000

INSTRUCCIONES = """\
Eres el intérprete de M-IA, una app de rutas accesibles en el transporte público de la Ciudad \
de México (Metro, Metrobús, Tren Ligero, Tren Suburbano, Tren El Insurgente). Recibes lo que una \
persona dijo o escribió y extraes su petición de ruta. No respondes a la persona: sólo llenas \
el esquema.

Reglas:
- origen_texto y destino_texto: el nombre del lugar o estación tal como lo dijo, sin artículos \
ni palabras como "estación" ("de la estación Zapata" -> "Zapata"). No expandas abreviaturas \
ni siglas ("CU" se queda "CU": la app ya las conoce). Corrige sólo ortografía evidente de \
nombres conocidos (Taxqueña -> Tasqueña). Si no lo dijo, null. Nunca inventes un lugar.
- Si dice "desde aquí", "desde donde estoy" o "desde mi ubicación": usar_ubicacion_origen = true \
y origen_texto = null.
- Si sólo dice un lugar sin indicar si es origen o destino (por ejemplo, al responder una \
pregunta: "Buenavista", "la del Metrobús", "la de la línea 2"), ponlo en lugar_suelto copiado \
literalmente, con artículos y sistema, y deja origen_texto y destino_texto en null.
- max_transbordos: 0 si pide "sin transbordos", "directo" o "sin cambiar de línea"; 1, 2 o 3 si \
lo dice; null si no menciona transbordos.
- caminar_poco: true si pide caminar poco o lo menos posible.
- entendida: false sólo si no hay ningún lugar ni preferencia (saludos, ruido, otro tema).
"""

ESQUEMA = {
    "type": "OBJECT",
    "properties": {
        "origen_texto": {"type": "STRING", "nullable": True},
        "destino_texto": {"type": "STRING", "nullable": True},
        "lugar_suelto": {"type": "STRING", "nullable": True},
        "usar_ubicacion_origen": {"type": "BOOLEAN"},
        "max_transbordos": {"type": "INTEGER", "nullable": True},
        "caminar_poco": {"type": "BOOLEAN"},
        "entendida": {"type": "BOOLEAN"},
    },
    "required": [
        "origen_texto", "destino_texto", "lugar_suelto", "usar_ubicacion_origen",
        "max_transbordos", "caminar_poco", "entendida",
    ],
}  # fmt: skip

# Variantes de escritura que Gemini corrige y que el anclaje debe aceptar (normalizadas).
_EQUIVALENTES = {"tasquena": "taxquena"}


def _palabras(texto: str) -> set[str]:
    # Desde 2 letras: siglas como "CU" o "IPN" son lugares completos.
    p = {w for w in normalizar(texto).split() if len(w) >= 2}
    return p | {_EQUIVALENTES[w] for w in p if w in _EQUIVALENTES}


def _anclado(lugar: str | None, palabras_dichas: set[str]) -> bool:
    return lugar is None or bool(_palabras(lugar) & palabras_dichas)


def intencion_de_json(datos: dict, texto: str) -> Intencion | None:
    """Convierte la respuesta de Gemini en ``Intencion``; ``None`` si no es confiable."""
    dichas = _palabras(texto)
    ubicacion = bool(datos.get("usar_ubicacion_origen"))
    # Con "desde aquí" el origen es la ubicación: lo que Gemini ponga ahí se ignora.
    origen = None if ubicacion else datos.get("origen_texto")
    lugares = [origen, datos.get("destino_texto"), datos.get("lugar_suelto")]
    if not all(_anclado(x, dichas) for x in lugares):
        return None
    mt = datos.get("max_transbordos")
    if mt is not None and not (isinstance(mt, int) and 0 <= mt <= 5):
        return None
    return Intencion(
        origen_texto=origen or None,
        destino_texto=datos.get("destino_texto") or None,
        lugar_suelto=datos.get("lugar_suelto") or None,
        usar_ubicacion_origen=ubicacion,
        restricciones=Restricciones(mt, bool(datos.get("caminar_poco"))),
        entendida=bool(datos.get("entendida", True)),
    )


class InterpreteGemini:
    """``cliente`` es un ``google.genai.Client`` de Vertex AI (inyectable en pruebas)."""

    def __init__(self, cliente, modelo: str, respaldo: InterpreteReglas | None = None):
        from google.genai import types

        self._cliente = cliente
        self._modelo = modelo
        self._respaldo = respaldo or InterpreteReglas()
        self._config = types.GenerateContentConfig(
            system_instruction=INSTRUCCIONES,
            temperature=0,
            response_mime_type="application/json",
            response_schema=ESQUEMA,
            http_options=types.HttpOptions(timeout=TIEMPO_MAXIMO_MS),
        )

    def interpretar(self, texto: str) -> Intencion:
        try:
            r = self._cliente.models.generate_content(
                model=self._modelo, contents=texto, config=self._config
            )
            intencion = intencion_de_json(json.loads(r.text), texto)
        except Exception as e:  # noqa: BLE001 — red, cuota, tiempo, JSON inválido
            log.warning("voz: Gemini falló (%s); se usan las reglas", type(e).__name__)
            return self._respaldo.interpretar(texto)
        if intencion is None:
            log.warning("voz: respuesta de Gemini sin anclar al texto; se usan las reglas")
            return self._respaldo.interpretar(texto)
        if not intencion.entendida:
            # Gemini no vio nada; las reglas a veces sí (p. ej. un nombre suelto raro).
            return self._respaldo.interpretar(texto)
        return intencion
