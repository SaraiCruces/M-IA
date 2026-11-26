import pytest
from pydantic import ValidationError

from app.config import Configuracion


def test_modo_por_defecto_es_local(monkeypatch):
    monkeypatch.delenv("RA_MODO", raising=False)
    assert Configuracion(_env_file=None).modo == "local"


def test_modo_se_lee_de_variable_de_entorno(monkeypatch):
    monkeypatch.setenv("RA_MODO", "gcp")
    monkeypatch.setenv("RA_GCP_PROYECTO", "proyecto-prueba")
    assert Configuracion(_env_file=None).modo == "gcp"


def test_la_voz_sigue_al_modo_salvo_que_se_indique(monkeypatch):
    """D-32: la 6B enciende la voz real sin encender lo demás."""
    monkeypatch.delenv("RA_MODO", raising=False)
    assert Configuracion(_env_file=None).voz == "local"
    c = Configuracion(_env_file=None, modo_voz="gcp", gcp_proyecto="p")
    assert (c.modo, c.voz) == ("local", "gcp")


def test_interprete_reglas_en_local_y_gemini_con_voz_real_salvo_que_se_pida():
    assert Configuracion(_env_file=None, modo="local").interprete == "reglas"
    real = {"modo_voz": "gcp", "gcp_proyecto": "p"}
    assert Configuracion(_env_file=None, **real).interprete == "gemini"
    # Con la prueba gratuita Gemini no está disponible: voz real con Chirp 3 + reglas.
    assert Configuracion(_env_file=None, interprete_voz="reglas", **real).interprete == "reglas"


@pytest.mark.parametrize("valores", [{"modo": "gcp"}, {"modo_voz": "gcp"}])
def test_gcp_sin_proyecto_detiene_el_arranque(monkeypatch, valores):
    monkeypatch.delenv("RA_GCP_PROYECTO", raising=False)
    with pytest.raises(ValidationError, match="RA_GCP_PROYECTO"):
        Configuracion(_env_file=None, **valores)


@pytest.mark.parametrize("valor", ["GCP", "nube", "", "local "])
def test_modo_invalido_detiene_el_arranque(monkeypatch, valor):
    # Un modo mal escrito no debe degradarse en silencio a "local" (ver app/config.py).
    monkeypatch.setenv("RA_MODO", valor)
    with pytest.raises(ValidationError):
        Configuracion(_env_file=None)


def test_secreto_jwt_corto_se_rechaza(monkeypatch):
    monkeypatch.setenv("RA_JWT_SECRETO", "corto")
    with pytest.raises(ValidationError, match="32 caracteres"):
        Configuracion(_env_file=None)
