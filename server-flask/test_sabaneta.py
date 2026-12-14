import pytest
import mysql.connector
from main import app, db_config


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client


@pytest.fixture
def admin_token(client):
    """Obtiene un token JWT real iniciando sesión con el administrador de la BD."""
    respuesta = client.post("/api/Login", json={
        "correo": "wilsonalaiga@gmail.com",
        "contraseña": "1234"
    })
    assert respuesta.status_code == 200
    return respuesta.get_json()["token"]


# 1. Prueba Unitaria de Autenticación (Login Administrador con BD real)
def test_login_administrador_real(client):
    respuesta = client.post("/api/Login", json={
        "correo": "wilsonalaiga@gmail.com",
        "contraseña": "1234"
    })
    datos = respuesta.get_json()

    assert respuesta.status_code == 200
    assert "token" in datos
    assert datos["user"]["rol"] == "administrador"


# 2. Prueba Unitaria de Seguridad (Rechazo de credenciales incorrectas)
def test_login_credenciales_invalidas(client):
    respuesta = client.post("/api/Login", json={
        "correo": "wilsonalaiga@gmail.com",
        "contraseña": "clave_incorrecta_999"
    })
    assert respuesta.status_code == 401
    assert respuesta.get_json()["message"] == "Correo o contraseña incorrectos"


# 3. Prueba Unitaria de Catálogo (Verificación del producto real ID 13 - Caramelo)
def test_obtener_producto_real_bd(client):
    respuesta = client.get("/api/Productos")
    productos = respuesta.get_json()

    assert respuesta.status_code == 200
    assert isinstance(productos, list)

    # Buscamos el registro real ID 13 ("Caramelo") de la tabla productos
    producto_caramelo = next((p for p in productos if p["id_productos"] == 13), None)
    assert producto_caramelo is not None
    assert producto_caramelo["nombre_prod"].strip() == "Caramelo"
    assert float(producto_caramelo["precio_caja"]) == 20.00
    assert producto_caramelo["tipo_prod"].strip() == "dulce masticable"


# 4. Prueba Unitaria de Control de Acceso RBAC (Bloqueo sin token JWT)
def test_seguridad_rbac_sin_token(client):
    respuesta = client.post("/api/Productos", data={
        "nombre_prod": "Producto Intruso",
        "precio_unitario": "5.00",
        "precio_caja": "50.00"
    })
    assert respuesta.status_code == 401


# 5. Prueba Unitaria de Gestión de Productos (Crear y Eliminar con Token Admin)
def test_crud_producto_administrador(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Crear producto temporal de prueba
    res_crear = client.post("/api/Productos", headers=headers, data={
        "nombre_prod": "Test_Unitario_Dulce",
        "tipo_prod": "Prueba",
        "precio_unitario": "2.50",
        "precio_caja": "60.00",
        "cantidad_caja": "24",
        "cantidad_display": "12",
        "stock_producto": "5"
    })
    assert res_crear.status_code == 201

    # Recuperar el ID creado en MySQL y eliminarlo para mantener limpia la BD
    conexion = mysql.connector.connect(**db_config)
    cursor = conexion.cursor(dictionary=True)
    cursor.execute("SELECT id_productos FROM productos WHERE nombre_prod = %s", ("Test_Unitario_Dulce",))
    creado = cursor.fetchone()
    cursor.close()
    conexion.close()

    assert creado is not None
    res_borrar = client.delete(f"/api/Productos/{creado['id_productos']}", headers=headers)
    assert res_borrar.status_code == 200


# 6. Prueba Unitaria de Cálculo de Promociones sobre Producto Real (ID 13)
def test_promocion_descuento_producto_real(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Aplicamos 25% de descuento sobre "Caramelo" (ID 13, precio_caja = 20.00 Bs -> esperado: 15.00 Bs)
    res_promo = client.post("/api/Promociones", headers=headers, json={
        "id_producto": 13,
        "porcentaje_descuento": 25,
        "precio_original": 20.00,
        "fecha_ini": "2026-11-19T14:00:00",
        "fecha_fin": "2026-12-31T23:59:00",
        "stock": 5
    })
    assert res_promo.status_code == 201

    # Verificamos el cálculo en la respuesta de /api/Promociones y limpiamos la prueba
    promos = client.get("/api/Promociones").get_json()
    promo_test = next((pr for pr in promos if pr["id_producto"] == 13 and float(pr["descuento"]) == 15.00), None)
    assert promo_test is not None

    client.delete(f"/api/Promociones/{promo_test['id']}", headers=headers)