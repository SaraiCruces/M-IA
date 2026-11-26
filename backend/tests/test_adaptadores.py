import pytest

from app.adaptadores import fabrica
from app.adaptadores.local.caminata import FACTOR_RODEO, CaminataLineaRecta
from app.config import Configuracion
from app.dominio.red import Punto, distancia_m


def test_caminata_local_aplica_factor_de_rodeo():
    a, b = Punto(19.43, -99.13), Punto(19.435, -99.13)
    assert CaminataLineaRecta().tramo(a, b).distancia_m == pytest.approx(
        distancia_m(a, b) * FACTOR_RODEO
    )


@pytest.mark.parametrize("sincrono", [True, False])
def test_el_bus_local_respeta_bus_sincrono(monkeypatch, sincrono):
    """En Cloud Run (6A) los eventos se procesan dentro de la petición (ver app/config.py)."""
    fabrica.bus.cache_clear()
    config = Configuracion(modo="local", bus_sincrono=sincrono)
    monkeypatch.setattr(fabrica, "obtener_configuracion", lambda: config)
    vistos = []
    b = fabrica.bus()
    b.suscribir("t", lambda d: vistos.append(d["id"]))
    b.publicar("t", {"id": 1})
    if sincrono:
        assert vistos == [1]  # ya procesado al volver de publicar, sin esperar
    b.esperar()
    assert vistos == [1]
    fabrica.bus.cache_clear()


def test_modo_gcp_sin_adaptador_falla_explicitamente(monkeypatch):
    fabrica.caminata.cache_clear()
    config = Configuracion(modo="gcp", gcp_proyecto="p")
    monkeypatch.setattr(fabrica, "obtener_configuracion", lambda: config)
    with pytest.raises(fabrica.AdaptadorNoDisponibleError):
        fabrica.caminata()
    fabrica.caminata.cache_clear()
