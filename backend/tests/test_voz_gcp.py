"""Adaptadores reales de voz (Fase 6B-1) con clientes falsos: sin red ni costo.

Las llamadas reales se miden aparte con data/scripts/probar_voz_gcp.py.
"""

import base64
import json
import logging
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.adaptadores.gcp.interprete import InterpreteGemini, intencion_de_json
from app.adaptadores.gcp.transcriptor import TranscriptorChirp
from app.dominio.voz import Restricciones
from app.main import app
from app.modulos.voz.endpoints import obtener_interprete, obtener_transcriptor

FRASE = "Quiero ir de La Raza al Centro Médico Siglo XXI sin transbordos"


# --------------------------------------------------------------------------- Chirp 3


class SpeechFalso:
    def __init__(self, textos=None, error=None):
        self.textos, self.error, self.peticiones = textos or [], error, []

    def recognize(self, request, timeout):
        self.peticiones.append((request, timeout))
        if self.error:
            raise self.error
        alternativas = [
            SimpleNamespace(alternatives=[SimpleNamespace(transcript=t)]) for t in self.textos
        ]
        return SimpleNamespace(results=alternativas)


def test_chirp_pide_es_mx_con_las_estaciones_como_frases():
    speech = SpeechFalso(["Quiero ir de Tasqueña", " al Zócalo."])
    t = TranscriptorChirp(speech, "proyecto", "us", ["Zócalo", "Tasqueña", "Zócalo", " "])
    r = t.transcribir(b"audio", "webm")
    assert (r.texto, r.simulada) == ("Quiero ir de Tasqueña al Zócalo.", False)
    peticion, tiempo = speech.peticiones[0]
    assert peticion.recognizer == "projects/proyecto/locations/us/recognizers/_"
    assert list(peticion.config.language_codes) == ["es-MX"]
    assert peticion.config.model == "chirp_3"
    frases = [p.value for p in peticion.config.adaptation.phrase_sets[0].inline_phrase_set.phrases]
    assert frases == ["Tasqueña", "Zócalo"]  # sin repetidos ni vacíos
    assert peticion.content == b"audio"
    assert tiempo <= 10


@pytest.mark.parametrize(
    "speech", [SpeechFalso([]), SpeechFalso(["  "]), SpeechFalso(error=TimeoutError())]
)
def test_chirp_sin_habla_o_con_falla_devuelve_none(speech):
    assert TranscriptorChirp(speech, "p", "us", []).transcribir(b"x", "webm") is None


# --------------------------------------------------------------------------- Gemini


class GeminiFalso:
    def __init__(self, respuesta=None, error=None):
        self.respuesta, self.error, self.textos = respuesta, error, []
        self.models = self

    def generate_content(self, model, contents, config):
        self.textos.append(contents)
        if self.error:
            raise self.error
        return SimpleNamespace(text=json.dumps(self.respuesta))


def _respuesta(**cambios):
    base = {
        "origen_texto": "La Raza", "destino_texto": "Centro Médico Siglo XXI",
        "lugar_suelto": None, "usar_ubicacion_origen": False, "max_transbordos": 0,
        "caminar_poco": False, "entendida": True,
    }  # fmt: skip
    return base | cambios


def test_gemini_traduce_la_respuesta_a_intencion():
    gemini = GeminiFalso(_respuesta())
    i = InterpreteGemini(gemini, "modelo").interpretar(FRASE)
    assert (i.origen_texto, i.destino_texto) == ("La Raza", "Centro Médico Siglo XXI")
    assert i.restricciones == Restricciones(max_transbordos=0, caminar_poco=False)
    assert gemini.textos == [FRASE]  # sólo el texto (regla 6): nada más sale hacia Gemini


def test_un_lugar_que_no_se_dijo_se_descarta_y_se_usan_las_reglas():
    """El modelo no puede inventar un destino: "Polanco" no está en la frase."""
    gemini = GeminiFalso(_respuesta(destino_texto="Polanco"))
    i = InterpreteGemini(gemini, "modelo").interpretar(FRASE)
    assert i.destino_texto == "centro medico siglo xxi"  # lo que entienden las reglas


def test_una_sigla_cuenta_como_lugar_dicho():
    i = intencion_de_json(
        _respuesta(origen_texto="Tasqueña", destino_texto="CU"), "de taxqueña a CU"
    )
    assert i is not None and i.destino_texto == "CU"


def test_la_correccion_taxquena_tasquena_cuenta_como_dicha():
    i = intencion_de_json(
        _respuesta(origen_texto="Tasqueña", destino_texto="Zócalo"), "de taxqueña al zócalo"
    )
    assert i is not None and i.origen_texto == "Tasqueña"


def test_desde_mi_ubicacion_no_deja_origen():
    i = intencion_de_json(
        _respuesta(origen_texto="mi casa", destino_texto="Zócalo", usar_ubicacion_origen=True),
        "desde aquí al Zócalo",
    )
    assert (i.origen_texto, i.usar_ubicacion_origen) == (None, True)


def test_lugar_suelto_se_conserva_literal_para_la_pista_de_sistema():
    i = intencion_de_json(
        _respuesta(origen_texto=None, destino_texto=None, lugar_suelto="la del Metrobús"),
        "la del Metrobús",
    )
    assert i.lugar_suelto == "la del Metrobús"


@pytest.mark.parametrize(
    "gemini",
    [
        GeminiFalso(error=TimeoutError()),
        GeminiFalso(_respuesta(max_transbordos=-1)),
        GeminiFalso(_respuesta(origen_texto=None, destino_texto=None, entendida=False)),
    ],
)
def test_si_gemini_falla_o_no_entiende_responden_las_reglas(gemini):
    i = InterpreteGemini(gemini, "modelo").interpretar(FRASE)
    assert i.origen_texto == "la raza" and i.restricciones.max_transbordos == 0


def test_los_logs_no_contienen_lo_que_se_dijo(caplog):
    caplog.set_level(logging.INFO)
    InterpreteGemini(GeminiFalso(error=RuntimeError(FRASE)), "modelo").interpretar(FRASE)
    TranscriptorChirp(SpeechFalso(error=RuntimeError(FRASE)), "p", "us", []).transcribir(
        b"x", "webm"
    )
    assert caplog.records, "se espera al menos un aviso de la falla"
    assert all("Raza" not in r.getMessage() for r in caplog.records)


# --------------------------------------------------------------------------- endpoint


def test_audio_sin_habla_responde_no_entendido():
    app.dependency_overrides[obtener_transcriptor] = lambda: TranscriptorChirp(
        SpeechFalso([]), "p", "us", []
    )
    app.dependency_overrides[obtener_interprete] = lambda: InterpreteGemini(
        GeminiFalso(_respuesta()), "m"
    )
    try:
        r = TestClient(app).post(
            "/voz/consulta",
            json={"audio_b64": base64.b64encode(b"ruido").decode(), "formato": "webm"},
        )
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 200
    assert r.json()["estado"] == "no_entendido"
