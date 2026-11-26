# Voz real: Chirp 3 e intérprete (Fase 6B-1)

- Fecha: 2026-11-26. Transcripción: Chirp 3, es-MX, `us`, con 403 nombres de estación como frases de adaptación. Intérprete: reglas (sin Gemini).
- Audios SINTÉTICOS de demostración (voz de Windows es-MX), no de personas.
- Generado por `data/scripts/probar_voz_gcp.py` (hace llamadas reales).

## Transcripción

| Audio | Esperado | Oído | Igual | s |
|---|---|---|---|---|
| flujo1.wav | Quiero ir de Tasqueña al Museo de la Ciudad de México sin transbordos | Quiero ir de Tasqueña al Museo de la Ciudad de México sin transbordos. | sí | 1.0 |
| cuautitlan-rosario.wav | Llévame de Cuautitlán a El Rosario | Llévame de Cuautitlán a El Rosario. | sí | 0.8 |
| popotla-zapata.wav | Quiero ir de Popotla a Zapata | Quiero ir de Popotla a Zapata. | sí | 0.8 |
| zapata-viaducto.wav | De Zapata a Viaducto | de Zapata a Viaducto | sí | 0.8 |
| la-del-metrobus.wav | La del Metrobús | la del Metrobús | sí | 0.9 |
| al-zocalo.wav | Quiero ir al Zócalo | Quiero ir al Zócalo. | sí | 0.7 |
| desde-mi-ubicacion.wav | Desde mi ubicación | desde mi ubicación | sí | 0.8 |

**7 de 7** idénticos (sin puntuación ni acentos).

## Audio real → reglas

| Audio | Oído | Interpretación |
|---|---|---|
| flujo1.wav | Quiero ir de Tasqueña al Museo de la Ciudad de México sin transbordos. | `{"origen_texto": "tasquena", "destino_texto": "museo de la ciudad de mexico", "restricciones": {"max_transbordos": 0, "caminar_poco": false}}` |
| cuautitlan-rosario.wav | Llévame de Cuautitlán a El Rosario. | `{"origen_texto": "cuautitlan", "destino_texto": "el rosario", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |
| popotla-zapata.wav | Quiero ir de Popotla a Zapata. | `{"origen_texto": "popotla", "destino_texto": "zapata", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |
| zapata-viaducto.wav | de Zapata a Viaducto | `{"origen_texto": "zapata", "destino_texto": "viaducto", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |
| la-del-metrobus.wav | la del Metrobús | `{"lugar_suelto": "la del metrobus", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |
| al-zocalo.wav | Quiero ir al Zócalo. | `{"destino_texto": "zocalo", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |
| desde-mi-ubicacion.wav | desde mi ubicación | `{"usar_ubicacion_origen": true, "restricciones": {"max_transbordos": null, "caminar_poco": false}}` |

## Interpretación de frases típicas

| Frase | Gemini | s | ¿Correcto? | Reglas | ¿Correcto? |
|---|---|---|---|---|---|
| Quiero ir de La Raza al Centro Médico Siglo XXI sin transbordos | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "la raza", "destino_texto": "centro medico siglo xxi", "restricciones": {"max_transbordos": 0, "caminar_poco": false}}` | sí |
| Me urge llegar a CU, salgo de Taxqueña | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "tasquena", "destino_texto": "cu", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |
| Llévame de Buenavista a Insurgentes caminando lo menos posible | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "buenavista", "destino_texto": "insurgentes", "restricciones": {"max_transbordos": null, "caminar_poco": true}}` | sí |
| Desde aquí al Zócalo, por favor | `(sin Gemini)` | 0.0 | — | `{"destino_texto": "zocalo", "usar_ubicacion_origen": true, "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |
| ¿Cómo llego al Museo de la Ciudad de México desde Pino Suárez? | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "pino suarez", "destino_texto": "museo de la ciudad de mexico", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |
| Necesito ir de Pantitlán a Observatorio, nada de cambiar de línea | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "pantitlan", "destino_texto": "observatorio", "restricciones": {"max_transbordos": 0, "caminar_poco": false}}` | sí |
| De Zapata a Viaducto con máximo un transbordo | `(sin Gemini)` | 0.0 | — | `{"origen_texto": "zapata", "destino_texto": "viaducto", "restricciones": {"max_transbordos": 1, "caminar_poco": false}}` | sí |
| Quiero ir a la Basílica | `(sin Gemini)` | 0.0 | — | `{"destino_texto": "la basilica", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |
| la del Metrobús | `(sin Gemini)` | 0.0 | — | `{"lugar_suelto": "la del metrobus", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |
| Hola, buenos días | `(sin Gemini)` | 0.0 | — | `{"lugar_suelto": "buenos dias", "restricciones": {"max_transbordos": null, "caminar_poco": false}}` | sí |

Gemini: no medido · Reglas: **10 de 10**.

> Las reglas se ajustaron el 2026-11-26 con tres de estas frases ("salgo de", "caminando lo menos posible", "nada de cambiar de línea"): su resultado aquí no mide cómo responden a frases nuevas. Para eso hace falta un conjunto de frases aparte.
