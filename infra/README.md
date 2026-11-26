# Despliegue en Google Cloud (Fase 6A)

M-IA corre en **un solo servicio de Cloud Run** que sirve la PWA y la API (`/api`) en una liga (D-30), con **Cloud SQL** (PostgreSQL 16 + PostGIS) y **Secret Manager**. En la etapa 6A los adaptadores siguen simulados (`RA_MODO=local`) y hay una sola instancia (D-31).

Todos los comandos son de **PowerShell** desde la raíz del repositorio. `infra/entorno.ps1` (ignorado por git; se copia de `entorno.ejemplo.ps1`) define el proyecto, la región y los nombres, y agrega `gcloud` al PATH.

## Publicar un cambio

```powershell
.\infra\desplegar.ps1
```

Construye la imagen en Cloud Build con el `Dockerfile` (5 a 10 minutos), crea una revisión nueva y le pasa todo el tráfico. La liga no cambia. Quien tenga la app abierta ve el aviso «Hay una versión nueva de M-IA».

## Revertir a la versión anterior

```powershell
. .\infra\entorno.ps1
gcloud run revisions list --service $RA_SERVICIO --region $RA_REGION --project $RA_PROYECTO
gcloud run services update-traffic $RA_SERVICIO --region $RA_REGION --project $RA_PROYECTO --to-revisions <REVISION>=100
```

## Probar contra la nube

```powershell
# e2e contra la liga pública (reinicia el escenario de demostración en la base de la nube):
# 1. Proxy y RA_BD_URL como en "Conectarse a la base" (los scripts de preparación lo usan).
# 2. Luego:
cd frontend; $env:RA_E2E_URL = '<liga>'; npx playwright test
```

## Conectarse a la base desde la laptop

El Cloud SQL Auth Proxy abre un túnel autenticado con la sesión de `gcloud`; la base no acepta conexiones directas desde internet.

```powershell
. .\infra\entorno.ps1
cloud-sql-proxy --gcloud-auth --address 127.0.0.1 --port 5433 $RA_CONEXION_SQL
```

En otra terminal, la URL se arma con la contraseña de Secret Manager (no la escribas en archivos):

```powershell
. .\infra\entorno.ps1
$pw = gcloud secrets versions access latest --secret ra-bd-contrasena --project $RA_PROYECTO
$env:RA_BD_URL = "postgresql+psycopg://ra:$pw@127.0.0.1:5433/rutaaccesible"; Remove-Variable pw
# Ahora funcionan los scripts de siempre contra la nube, p. ej.:
backend\.venv\Scripts\python data\scripts\crear_moderador_dev.py
```

Después de escribir en la base desde un script, llama `POST /api/operacion/recalcular-estados` (rol moderador) para que la API invalide su caché.

## Preparación inicial (ya hecha el 2026-11-26)

Quedan aquí para repetirla en otro proyecto o explicarla. Cada paso que genera costo se confirmó antes.

1. **Proyecto y presupuesto.** Prueba gratuita ligada al proyecto. Presupuesto de **5,000 MXN** (la cuenta de facturación está en pesos) con alertas al 50, 80 y 100 %:
   `gcloud billing budgets create --billing-account=<CUENTA> --budget-amount=5000MXN --filter-projects=projects/<PROYECTO> --threshold-rule=percent=0.5 --threshold-rule=percent=0.8 --threshold-rule=percent=1.0`
2. **APIs:** `run`, `sqladmin`, `secretmanager`, `cloudbuild`, `artifactregistry`, `iam`, `billingbudgets`.
3. **Cloud SQL** en `northamerica-south1` (Querétaro): `gcloud sql instances create m-ia-db --database-version=POSTGRES_16 --edition=ENTERPRISE --tier=db-f1-micro --storage-type=SSD --storage-size=10 --availability-type=zonal --backup-start-time=09:00`; base `rutaaccesible` y usuario `ra`.
4. **Cuentas de servicio**: `m-ia-api` (con la que corre la app) con sólo `roles/cloudsql.client`, `roles/speech.client` (6B-1) y lectura de sus tres secretos; `m-ia-build` (con la que construye Cloud Build) con `roles/run.builder`. En proyectos nuevos la cuenta de cómputo por omisión ya no tiene permisos para construir, y es mejor una cuenta dedicada que ampliar esa.
5. **Secretos** `ra-jwt-secreto`, `ra-bd-contrasena` y `ra-bd-url` (la URL usa el socket `/cloudsql/<conexión>` de Cloud Run). Se generan al azar y se suben desde un archivo **sin salto de línea final**: desde PowerShell 5.1, `"valor" | gcloud ... --data-file=-` agrega `\r\n` y rompe la URL de la base.
6. **Datos**, por el proxy: `alembic upgrade head`, `cargar_gtfs.py`, `cargar_inventario_demo.py` y `aplicar_escenario_demo.py flujo1 --reiniciar` (unos 80 s en total).
7. **Despliegue** con `desplegar.ps1`.

## Voz real (6B-1, D-32)

`infra/entorno.ps1` define `$RA_MODO_VOZ = 'gcp'` (Chirp 3) y `$RA_INTERPRETE_VOZ = 'reglas'`. Para encender Gemini con una cuenta de facturación de pago:

```powershell
. .\infra\entorno.ps1
gcloud projects add-iam-policy-binding $RA_PROYECTO --member "serviceAccount:$RA_CUENTA_SERVICIO" --role roles/aiplatform.user --condition=None
# en infra/entorno.ps1: $RA_INTERPRETE_VOZ = 'gemini'; luego:
.\infra\desplegar.ps1
```

Medir antes y después con `data/scripts/probar_voz_gcp.py` (ver su docstring).

## Notas

- `gcloud` en Windows: usa PowerShell. En Git Bash, el script `gcloud` toma el Python de MSYS y falla; y llamar `gcloud.cmd` por su ruta con espacios falla si los argumentos llevan `=`.
- `gcloud components install` en modo no interactivo pide antes `$env:CLOUDSDK_PYTHON = (gcloud components copy-bundled-python)`.
- Costo esperado: Cloud SQL más pequeño y una instancia de Cloud Run siempre encendida; revísalo en **Facturación → Informes** los primeros días.
