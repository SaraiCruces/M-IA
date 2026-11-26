"""TranscriptorVoz real: Speech-to-Text v2 con Chirp 3 en es-MX (Fase 6B-1, D-24, D-32).

Verificado el 2026-11-26 en el proyecto: Chirp 3 con es-MX está disponible en la
multirregión ``us`` (GA), acepta WebM/Opus (Chrome, Android) y WAV con decodificación
automática y responde en ~0.8 s para frases de 5 s.

**Frases de adaptación.** Se pasan los nombres de las estaciones con un refuerzo moderado:
sin ellas Chirp oye "Taxqueña"; con ellas, "Tasqueña". El geocodificador ya tolera esas
variantes, pero reconocer bien el nombre mejora también lo que se muestra a la persona.

**Privacidad (regla 6).** Sólo se envía el audio: nunca el perfil. El audio no se guarda
ni se registra, y en los logs sólo queda si la transcripción funcionó, no lo que se dijo.
"""

import logging
from collections.abc import Iterable

from app.dominio.voz import Transcripcion

log = logging.getLogger(__name__)

# Refuerzo de las frases (0–20 según la API). Uno alto haría que cualquier palabra parecida
# "se convirtiera" en una estación; con 456 frases, uno moderado basta para el acento.
REFUERZO_ESTACIONES = 8.0
TIEMPO_MAXIMO_S = 8.0
MODELO = "chirp_3"
IDIOMA = "es-MX"


class TranscriptorChirp:
    """Transcribe con Chirp 3. ``cliente`` es un ``speech_v2.SpeechClient`` (inyectable)."""

    def __init__(self, cliente, proyecto: str, ubicacion: str, frases: Iterable[str]):
        from google.cloud import speech_v2

        self._speech = speech_v2
        self._cliente = cliente
        self._reconocedor = f"projects/{proyecto}/locations/{ubicacion}/recognizers/_"
        unicas = sorted({f.strip() for f in frases if f and f.strip()})
        self._config = speech_v2.RecognitionConfig(
            auto_decoding_config=speech_v2.AutoDetectDecodingConfig(),
            language_codes=[IDIOMA],
            model=MODELO,
            features=speech_v2.RecognitionFeatures(enable_automatic_punctuation=True),
            adaptation=speech_v2.SpeechAdaptation(
                phrase_sets=[
                    speech_v2.SpeechAdaptation.AdaptationPhraseSet(
                        inline_phrase_set=speech_v2.PhraseSet(
                            phrases=[{"value": f, "boost": REFUERZO_ESTACIONES} for f in unicas]
                        )
                    )
                ]
            ),
        )

    def transcribir(self, audio: bytes, formato: str) -> Transcripcion | None:
        """Texto reconocido, o ``None`` si no se oyó nada o el servicio falló.

        ``formato`` no hace falta: la decodificación automática lee el contenedor (WebM, OGG,
        MP4, WAV). Un fallo no se propaga: la persona recibe "no te entendí" y puede
        escribirlo, en vez de un error 500.
        """
        try:
            r = self._cliente.recognize(
                request=self._speech.RecognizeRequest(
                    recognizer=self._reconocedor, config=self._config, content=audio
                ),
                timeout=TIEMPO_MAXIMO_S,
            )
        except Exception as e:  # noqa: BLE001 — cualquier fallo de red o de la API
            log.warning("voz: Speech-to-Text falló (%s)", type(e).__name__)
            return None
        partes = [x.alternatives[0].transcript.strip() for x in r.results if x.alternatives]
        texto = " ".join(p for p in partes if p)
        if not texto:
            log.info("voz: audio sin habla reconocible")
            return None
        # Chirp 3 no informa confianza (devuelve 0.0); se reporta 1.0 para no confundirlo con
        # una transcripción dudosa. La aclaración la decide el resolvedor, no este número.
        return Transcripcion(texto, confianza=1.0, simulada=False)
