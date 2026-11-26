# Publica M-IA en Cloud Run (Fase 6A, D-30 y D-31). Uso, desde la raíz del repositorio:
#
#   .\infra\desplegar.ps1
#
# Construye la imagen en Cloud Build a partir del Dockerfile (la laptop no construye nada),
# crea una revisión nueva del servicio y le pasa el 100 % del tráfico. La liga no cambia.
# Para regresar a la versión anterior: ver "Revertir" en infra/README.md.
#
# La configuración (proyecto, región, instancia) vive en infra/entorno.ps1 (ignorado por git;
# se copia de infra/entorno.ejemplo.ps1). No tiene secretos: están en Secret Manager y Cloud
# Run los lee directamente.

# 'Continue' y no 'Stop': gcloud escribe su progreso en stderr y PowerShell 5.1 lo convertiría
# en un error que detiene el script. El éxito se revisa con $LASTEXITCODE.
$ErrorActionPreference = 'Continue'
$raiz = Split-Path -Parent $PSScriptRoot

# Cambios sin confirmar: se despliega lo que hay en disco, pero conviene saberlo.
$pendientes = git -C $raiz status --porcelain
if ($pendientes) { Write-Warning "Hay cambios sin commit; se desplegará lo que está en disco." }

if (-not (Test-Path (Join-Path $PSScriptRoot 'entorno.ps1'))) { throw 'Falta infra/entorno.ps1 (copia infra/entorno.ejemplo.ps1).' }
$revision = (git -C $raiz rev-parse --short HEAD).Trim()
. (Join-Path $PSScriptRoot 'entorno.ps1')
Write-Host "Desplegando M-IA ($revision) en $RA_REGION, proyecto $RA_PROYECTO..."

gcloud run deploy $RA_SERVICIO `
  --project $RA_PROYECTO `
  --region $RA_REGION `
  --source $raiz `
  --service-account "$RA_CUENTA_SERVICIO" `
  --build-service-account "projects/$RA_PROYECTO/serviceAccounts/$RA_CUENTA_CONSTRUCCION" `
  --add-cloudsql-instances $RA_CONEXION_SQL `
  --set-secrets "RA_BD_URL=ra-bd-url:latest,RA_JWT_SECRETO=ra-jwt-secreto:latest" `
  --set-env-vars "RA_MODO=local,RA_MODO_VOZ=$RA_MODO_VOZ,RA_INTERPRETE_VOZ=$RA_INTERPRETE_VOZ,RA_GCP_PROYECTO=$RA_PROYECTO,RA_BUS_SINCRONO=true" `
  --update-labels "commit=$revision" `
  --cpu 1 --memory 1Gi `
  --min-instances 1 --max-instances 1 `
  --concurrency 40 --timeout 60 `
  --allow-unauthenticated `
  --quiet
if ($LASTEXITCODE -ne 0) { throw "El despliegue falló (código $LASTEXITCODE)." }

$url = gcloud run services describe $RA_SERVICIO --project $RA_PROYECTO --region $RA_REGION --format 'value(status.url)'
$salud = Invoke-RestMethod "$url/api/salud"
Write-Host "Listo: $url  (API $($salud.estado), modo $($salud.modo), versión $($salud.version))"
