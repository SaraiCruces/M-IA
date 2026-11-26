# Copia este archivo como infra/entorno.ps1 (ignorado por git) y llena tus valores.
# No lleva secretos: las contraseñas y el secreto JWT están en Secret Manager.
$env:Path = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin;$env:Path"
$RA_PROYECTO = 'tu-proyecto-gcp'
$RA_REGION = 'northamerica-south1'          # Querétaro (05-servicios-gcp.md §8.4)
$RA_SERVICIO = 'm-ia'                       # nombre del servicio de Cloud Run (aparece en la liga)
$RA_INSTANCIA_SQL = 'm-ia-db'
$RA_CONEXION_SQL = "${RA_PROYECTO}:${RA_REGION}:${RA_INSTANCIA_SQL}"
$RA_CUENTA_SERVICIO = "m-ia-api@$RA_PROYECTO.iam.gserviceaccount.com"     # con la que corre la app
$RA_CUENTA_CONSTRUCCION = "m-ia-build@$RA_PROYECTO.iam.gserviceaccount.com" # con la que construye Cloud Build

# Adaptadores por puerto (D-32). Voz real: Chirp 3 (Speech-to-Text v2). El intérprete es
# 'reglas' porque Gemini en Vertex AI exige cuenta de facturación de pago; con una cuenta de
# pago se cambia a 'gemini' (y se da roles/aiplatform.user a la cuenta m-ia-api).
$RA_MODO_VOZ = 'gcp'
$RA_INTERPRETE_VOZ = 'reglas'
