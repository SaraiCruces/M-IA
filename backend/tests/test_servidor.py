"""Aplicación pública de la Fase 6 (D-30): PWA y API en una sola URL."""

import json

import pytest
from fastapi.testclient import TestClient

from app.servidor import INMUTABLE, SIN_CACHE, crear_publica


@pytest.fixture
def dist(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<!doctype html><title>M-IA</title>" + " " * 2000)
    (tmp_path / "sw.js").write_text("self.addEventListener('install', () => {})")
    (tmp_path / "favicon.svg").write_text("<svg/>")
    (tmp_path / "assets" / "index-abc123.js").write_text("console.log('m-ia');" * 200)
    (tmp_path.parent / "secreto.txt").write_text("no debe salir")
    return tmp_path


@pytest.fixture
def cliente(dist):
    return TestClient(crear_publica(dist))


def test_la_api_vive_bajo_api(cliente):
    r = cliente.get("/api/salud")
    assert r.status_code == 200
    assert r.json()["estado"] == "ok"


@pytest.mark.parametrize("ruta", ["/", "/planear", "/ruta/1", "/estaciones"])
def test_las_rutas_de_la_spa_devuelven_index_sin_cache(cliente, ruta):
    r = cliente.get(ruta)
    assert r.status_code == 200
    assert "<title>M-IA</title>" in r.text
    assert r.headers["cache-control"] == SIN_CACHE


def test_el_service_worker_se_revalida_y_los_assets_son_inmutables(cliente):
    """Sin esto la versión nueva no llega: el sw.js viejo seguiría en la caché del navegador."""
    assert cliente.get("/sw.js").headers["cache-control"] == SIN_CACHE
    assert cliente.get("/assets/index-abc123.js").headers["cache-control"] == INMUTABLE


def test_un_archivo_que_no_existe_es_404_y_no_index(cliente):
    # Si se devolviera index.html, el navegador lo intentaría ejecutar como JavaScript.
    assert cliente.get("/assets/index-viejo.js").status_code == 404


@pytest.mark.parametrize(
    "ruta", ["/../secreto.txt", "/%2e%2e/secreto.txt", "/assets/../../secreto.txt"]
)
def test_no_sirve_archivos_fuera_de_dist(cliente, ruta):
    r = cliente.get(ruta)
    assert "no debe salir" not in r.text


def test_comprime_la_pwa(cliente):
    r = cliente.get("/assets/index-abc123.js", headers={"Accept-Encoding": "gzip"})
    assert r.headers["content-encoding"] == "gzip"


def test_no_comprime_dos_veces_la_api(cliente):
    """api-core ya comprime; si la aplicación pública volviera a hacerlo, el cliente recibiría
    gzip dentro de gzip y no podría leer el JSON."""
    r = cliente.get("/api/openapi.json", headers={"Accept-Encoding": "gzip"})
    assert r.headers["content-encoding"] == "gzip"
    assert json.loads(r.content)["info"]["title"].startswith("M-IA")


def test_sin_pwa_compilada_lo_dice(tmp_path):
    r = TestClient(crear_publica(tmp_path)).get("/planear")
    assert r.status_code == 503
