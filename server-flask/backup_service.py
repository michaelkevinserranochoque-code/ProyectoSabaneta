import os
import subprocess
import zipfile
from datetime import datetime, timedelta

# --- CONFIGURACIÓN (lee variables de entorno en la nube y usa valores locales por defecto) ---
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_USER = os.getenv("DB_USER", "root")
DB_PASS = os.getenv("DB_PASS", "")
DB_NAME = os.getenv("DB_NAME", "sabaneta")

# Detecta automáticamente Windows (XAMPP) o Linux (servidor en la nube)
RUTA_XAMPP = r"C:\xampp\mysql\bin\mysqldump.exe"
DEFAULT_DUMP = RUTA_XAMPP if (os.name == "nt" and os.path.exists(RUTA_XAMPP)) else "mysqldump"
MYSQLDUMP_PATH = os.getenv("MYSQLDUMP_PATH", DEFAULT_DUMP)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CARPETA_IMAGENES = os.path.join(BASE_DIR, "uploads")
CARPETA_BACKUPS = os.path.join(BASE_DIR, "backups")
DIAS_RETENCION = 30


def generar_backup_zip():
    """Exporta la BD MySQL + carpeta de imágenes en un .zip y borra backups antiguos."""
    os.makedirs(CARPETA_BACKUPS, exist_ok=True)
    fecha = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    archivo_sql = os.path.join(CARPETA_BACKUPS, f"sabaneta_{fecha}.sql")
    archivo_zip = os.path.join(CARPETA_BACKUPS, f"backup_sabaneta_{fecha}.zip")

    # 1. Exportar base de datos MySQL (compatible con servidores en la nube)
    comando = [
        MYSQLDUMP_PATH,
        f"-h{DB_HOST}",
        f"-P{DB_PORT}",
        f"-u{DB_USER}",
    ]
    if DB_PASS:
        comando.append(f"-p{DB_PASS}")

    comando.extend([
        "--single-transaction",
        "--no-tablespaces",
        "--routines",
        "--triggers",
        DB_NAME,
    ])

    with open(archivo_sql, "w", encoding="utf-8") as f:
        subprocess.run(comando, stdout=f, check=True)

    # 2. Comprimir el .sql + imágenes en un solo .zip
    with zipfile.ZipFile(archivo_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(archivo_sql, arcname=os.path.basename(archivo_sql))
        if os.path.exists(CARPETA_IMAGENES):
            for raiz, _, archivos in os.walk(CARPETA_IMAGENES):
                for archivo in archivos:
                    ruta_completa = os.path.join(raiz, archivo)
                    ruta_en_zip = os.path.relpath(ruta_completa, BASE_DIR)
                    zf.write(ruta_completa, arcname=ruta_en_zip)

    # Eliminar el .sql temporal
    os.remove(archivo_sql)

    # 3. Limpiar backups con más de 30 días
    limite = datetime.now() - timedelta(days=DIAS_RETENCION)
    for nombre in os.listdir(CARPETA_BACKUPS):
        if nombre.endswith(".zip"):
            ruta = os.path.join(CARPETA_BACKUPS, nombre)
            if datetime.fromtimestamp(os.path.getmtime(ruta)) < limite:
                os.remove(ruta)

    print(f"[BACKUP AUTOMÁTICO] Respaldo generado: {archivo_zip}")
    return archivo_zip