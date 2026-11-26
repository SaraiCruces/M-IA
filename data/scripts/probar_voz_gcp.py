"""Mide la voz REAL (Fase 6B-1): Chirp 3 con los audios de demostración y el intérprete
(Gemini y reglas) con frases típicas. Escribe data/reportes/voz-gcp.md.

Hace llamadas reales que consumen crédito (centavos): por eso no es una prueba automática.
Los audios son SINTÉTICOS (voz de Windows es-MX, data/demo/audios/), no de personas.

Con ``--sin-gemini`` no llama a Gemini (con la prueba gratuita de Google Cloud responde 403:
exige cuenta de pago) y mide la cadena desplegada: Chirp 3 + reglas.

Uso (desde la raíz, en PowerShell; ver infra/README.md):
    . .\\infra\\entorno.ps1
    $env:RA_GCP_PROYECTO = $RA_PROYECTO
    $env:RA_GCP_TOKEN = gcloud auth print-access-token   # o credenciales por omisión (ADC)
    backend\\.venv\\Scripts\\python data\\scripts\\probar_voz_gcp.py [--sin-gemini]
"""

import csv
import json
import os
import re
import sys
import time
from dataclasses import asdict
from datetime import date
from pathlib import Path

from google import genai
from google.cloud import speech_v2

from app.adaptadores.gcp.interprete import InterpreteGemini
from app.adaptadores.gcp.transcriptor import TranscriptorChirp
from app.adaptadores.local.interprete import InterpreteReglas
from app.config import obtener_configuracion
from app.dominio.voz import normalizar

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "data" / "reportes" / "voz-gcp.md"

# Frases típicas y lo mínimo que debe entenderse de cada una:
# (frase, origen, destino, max_transbordos, caminar_poco, ubicacion). None = no se exige.
FRASES = [
    ("Quiero ir de La Raza al Centro Médico Siglo XXI sin transbordos",
     "raza", "siglo", 0, None, False),
    ("Me urge llegar a CU, salgo de Taxqueña", "tasque", "cu", None, None, False),
    ("Llévame de Buenavista a Insurgentes caminando lo menos posible",
     "buenavista", "insurgentes", None, True, False),
    ("Desde aquí al Zócalo, por favor", None, "zocalo", None, None, True),
    ("¿Cómo llego al Museo de la Ciudad de México desde Pino Suárez?",
     "pino", "museo", None, None, False),
    ("Necesito ir de Pantitlán a Observatorio, nada de cambiar de línea",
     "pantitlan", "observatorio", 0, None, False),
    ("De Zapata a Viaducto con máximo un transbordo", "zapata", "viaducto", 1, None, False),
    ("Quiero ir a la Basílica", None, "basilica", None, None, False),
    ("la del Metrobús", None, None, None, None, False),
    ("Hola, buenos días", None, None, None, None, False),
]  # fmt: skip


def credenciales():
    token = os.environ.get("RA_GCP_TOKEN")
    if not token:
        return None  # credenciales por omisión (ADC o la cuenta de servicio en la nube)
    from google.oauth2.credentials import Credentials

    return Credentials(token)


def sin_puntuacion(t: str) -> str:
    return re.sub(r"[^\w ]", "", normalizar(t)).strip()


def cumple(intencion, esperado) -> bool:
    _, o, d, mt, cp, ub = esperado
    ok = True
    if o is not None:
        ok &= o in normalizar(intencion.origen_texto or "")
    if d is not None:
        ok &= d in normalizar(intencion.destino_texto or intencion.lugar_suelto or "")
    if mt is not None:
        ok &= intencion.restricciones.max_transbordos == mt
    if cp is not None:
        ok &= intencion.restricciones.caminar_poco == cp
    return ok and intencion.usar_ubicacion_origen == ub


def corto(i) -> str:
    if i is None:
        return "(sin Gemini)"
    d = {k: v for k, v in asdict(i).items() if v not in (None, False) and k != "entendida"}
    return json.dumps(d, ensure_ascii=False).replace("|", "/")


def main() -> None:
    con_gemini = "--sin-gemini" not in sys.argv
    config = obtener_configuracion()
    proyecto = config.gcp_proyecto
    if not proyecto:
        sys.exit("Falta RA_GCP_PROYECTO.")
    cred = credenciales()
    with (RAIZ / "data/demo/estaciones_red.csv").open(encoding="utf-8") as f:
        nombres = sorted({r["nombre"] for r in csv.DictReader(f)})

    speech = speech_v2.SpeechClient(
        credentials=cred,
        client_options={"api_endpoint": f"{config.voz_ubicacion}-speech.googleapis.com"},
    )
    transcriptor = TranscriptorChirp(speech, proyecto, config.voz_ubicacion, nombres)
    gemini = None
    if con_gemini:
        cliente = genai.Client(
            vertexai=True, project=proyecto, location=config.gemini_ubicacion, credentials=cred
        )
        gemini = InterpreteGemini(cliente, config.gemini_modelo)
    reglas = InterpreteReglas()

    interprete = (
        f"`{config.gemini_modelo}` (`{config.gemini_ubicacion}`) y reglas"
        if con_gemini
        else "reglas (sin Gemini)"
    )
    lineas = [
        "# Voz real: Chirp 3 e intérprete (Fase 6B-1)",
        "",
        f"- Fecha: {date.today().isoformat()}. Transcripción: Chirp 3, es-MX, "
        f"`{config.voz_ubicacion}`, con {len(nombres)} nombres de estación como frases de "
        f"adaptación. Intérprete: {interprete}.",
        "- Audios SINTÉTICOS de demostración (voz de Windows es-MX), no de personas.",
        "- Generado por `data/scripts/probar_voz_gcp.py` (hace llamadas reales).",
        "",
        "## Transcripción",
        "",
        "| Audio | Esperado | Oído | Igual | s |",
        "|---|---|---|---|---|",
    ]
    catalogo = json.loads((RAIZ / "data/demo/audios/transcripciones.json").read_text("utf-8"))
    iguales = 0
    oidos = []
    for a in catalogo["audios"]:
        audio = (RAIZ / "data/demo/audios" / a["archivo"]).read_bytes()
        t = time.perf_counter()
        r = transcriptor.transcribir(audio, "wav")
        s = time.perf_counter() - t
        oido = r.texto if r else "(nada)"
        igual = r is not None and sin_puntuacion(oido) == sin_puntuacion(a["texto"])
        iguales += igual
        oidos.append((a["archivo"], oido))
        si_no = "sí" if igual else "no"
        lineas.append(f"| {a['archivo']} | {a['texto']} | {oido} | {si_no} | {s:.1f} |")
        print(f"{a['archivo']}: {oido!r} ({s:.1f}s)")
    total = len(catalogo["audios"])
    lineas += ["", f"**{iguales} de {total}** idénticos (sin puntuación ni acentos).", ""]

    # La cadena desplegada: lo que oyó Chirp 3, interpretado por las reglas.
    lineas += ["## Audio real → reglas", "", "| Audio | Oído | Interpretación |", "|---|---|---|"]
    for archivo, oido in oidos:
        lineas.append(f"| {archivo} | {oido} | `{corto(reglas.interpretar(oido))}` |")
    lineas += [
        "",
        "## Interpretación de frases típicas",
        "",
        "| Frase | Gemini | s | ¿Correcto? | Reglas | ¿Correcto? |",
        "|---|---|---|---|---|---|",
    ]
    bien_g = bien_r = 0
    for esperado in FRASES:
        frase = esperado[0]
        t = time.perf_counter()
        ig = gemini.interpretar(frase) if gemini else None
        s = time.perf_counter() - t
        ir = reglas.interpretar(frase)
        cg = ig is not None and cumple(ig, esperado)
        cr = cumple(ir, esperado)
        bien_g += cg
        bien_r += cr
        marca_g = "sí" if cg else ("—" if ig is None else "**no**")
        marca_r = "sí" if cr else "**no**"
        fila = f"| {frase} | `{corto(ig)}` | {s:.1f} | {marca_g} | `{corto(ir)}` | {marca_r} |"
        lineas.append(fila)
        print(f"{frase!r}: gemini={marca_g} reglas={marca_r}")
    total_g = f"**{bien_g} de {len(FRASES)}**" if gemini else "no medido"
    lineas += [
        "",
        f"Gemini: {total_g} · Reglas: **{bien_r} de {len(FRASES)}**.",
        "",
        '> Las reglas se ajustaron el 2026-11-26 con tres de estas frases ("salgo de", '
        '"caminando lo menos posible", "nada de cambiar de línea"): su resultado aquí no mide '
        "cómo responden a frases nuevas. Para eso hace falta un conjunto de frases aparte.",
        "",
    ]
    SALIDA.write_text("\n".join(lineas), encoding="utf-8", newline="\n")
    print(f"Reporte: {SALIDA}")


if __name__ == "__main__":
    main()
