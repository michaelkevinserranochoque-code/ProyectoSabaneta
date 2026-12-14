import os
from datetime import timedelta
from functools import wraps

import mysql.connector
from apscheduler.schedulers.background import BackgroundScheduler
from flask import Flask, jsonify, request, send_file, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from backup_service import generar_backup_zip

app = Flask(__name__)

# Permite detectar correctamente HTTPS detrás de servidores en la nube (Railway/Render)
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

# Configuración de CORS (en producción puedes definir FRONTEND_URL con tu link de Vercel)
frontend_url = os.getenv("FRONTEND_URL", "*")
if frontend_url == "*":
    CORS(app)
else:
    CORS(app, origins=[url.strip() for url in frontend_url.split(",")])

app.config["JWT_SECRET_KEY"] = os.getenv(
    "JWT_SECRET_KEY", "sabaneta_481184026_danitza_zeballos_prod_2026"
)
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=8)
jwt = JWTManager(app)


# Decorador personalizado para exigir token válido + rol de administrador
def admin_required():
    def wrapper(fn):
        @wraps(fn)
        @jwt_required()
        def decorator(*args, **kwargs):
            claims = get_jwt()
            if claims.get("rol") != "administrador":
                return jsonify({"error": "Acceso denegado: Se requiere rol de administrador"}), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper


UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER


# Ruta para servir las imágenes subidas al frontend
@app.route("/uploads/<filename>")
def uploaded_file(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


# Configuración de Base de Datos (lee variables en la nube y usa XAMPP por defecto en local)
db_config = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASS", ""),
    "database": os.getenv("DB_NAME", "sabaneta"),
}


def construir_url_imagen(filename):
    base_url = os.getenv("BACKEND_URL", request.host_url).rstrip("/")
    return f"{base_url}/uploads/{filename}"


# --- RUTA DE REGISTRO ---
@app.route("/api/Registro", methods=["POST"])
def registro():
    datos = request.get_json()
    nombres = datos.get("nombres")
    apellidos = datos.get("apellidos")
    correo = datos.get("correo")
    password_plano = datos.get("contraseña")
    telefono = datos.get("telefono")

    if not password_plano:
        return jsonify({"error": "La contraseña no puede estar vacía"}), 400

    password_encriptado = generate_password_hash(password_plano)
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()
        query = """
            INSERT INTO usuario (nombres, apellidos, correo, contraseña, telefono, rol) 
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        valores = (nombres, apellidos, correo, password_encriptado, telefono, "cliente")
        cursor.execute(query, valores)
        conexion.commit()
        cursor.close()
        conexion.close()

        return jsonify({"mensaje": "Usuario registrado con éxito"}), 201
    except Exception as e:
        return jsonify({"error": f"Fallo en la creación de usuario: {str(e)}"}), 500


# --- RUTA DE LOGIN (UNIFICADA) ---
@app.route("/api/Login", methods=["POST"])
def login():
    data = request.json
    correo = data.get("correo")
    password_plano = data.get("contraseña")

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        query = "SELECT id_usuario, nombres, contraseña, rol FROM usuario WHERE correo = %s"
        cursor.execute(query, (correo,))
        user = cursor.fetchone()

        cursor.close()
        conexion.close()

        if user and check_password_hash(user["contraseña"], password_plano):
            access_token = create_access_token(
                identity=str(user["id_usuario"]),
                additional_claims={"rol": user["rol"]},
            )

            return jsonify({
                "token": access_token,
                "user": {
                    "id_usuario": user["id_usuario"],
                    "nombres": user["nombres"],
                    "rol": user["rol"],
                },
            }), 200
        else:
            return jsonify({"message": "Correo o contraseña incorrectos"}), 401

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/Configuracion", methods=["GET"])
def obtener_configuracion():
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        cursor.execute("SELECT clave, valor FROM configuracion")
        filas = cursor.fetchall()

        config_dict = {fila["clave"]: fila["valor"] for fila in filas}

        cursor.close()
        conexion.close()

        return jsonify(config_dict), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- RUTA PROTEGIDA SOLO PARA ADMINISTRADORES ---
@app.route("/api/ActualizarConfig", methods=["POST"])
@admin_required()
def actualizar_config():
    claims = get_jwt()
    if claims.get("rol") != "administrador":
        return jsonify({"error": "Acceso denegado: Se requiere rol de administrador"}), 403

    datos = request.get_json()
    clave = datos.get("clave")
    nuevo_valor = datos.get("valor")

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()
        query = """
            INSERT INTO configuracion (clave, valor) 
            VALUES (%s, %s) 
            ON DUPLICATE KEY UPDATE valor = %s
        """
        cursor.execute(query, (clave, nuevo_valor, nuevo_valor))
        conexion.commit()
        cursor.close()
        conexion.close()

        return jsonify({"mensaje": f"'{clave}' actualizado con éxito"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- RUTAS DE PRODUCTOS ---
@app.route("/api/Productos", methods=["GET"])
def obtener_productos():
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        query = """
            SELECT 
                id_productos,
                nombre_prod,
                cantidad_caja,
                cantidad_display,
                precio_caja,
                tipo_prod,
                precio_unitario,
                stock_producto,
                COALESCE(imagen, '/imagenes/productos/Aksu Bolsa.png') AS imagen
            FROM productos
            ORDER BY id_productos DESC
        """
        cursor.execute(query)
        productos = cursor.fetchall()

        cursor.close()
        conexion.close()
        return jsonify(productos), 200
    except Exception as e:
        print("Error en GET Productos:", str(e))
        return jsonify([]), 500


@app.route("/api/Productos", methods=["POST"])
@admin_required()
def crear_producto():
    nombre_prod = request.form.get("nombre_prod")
    tipo_prod = request.form.get("tipo_prod", "General")
    precio_unitario = request.form.get("precio_unitario", 0)
    precio_caja = request.form.get("precio_caja", 0)
    cantidad_caja = request.form.get("cantidad_caja", 0)
    cantidad_display = request.form.get("cantidad_display", 0)
    imagen_manual = request.form.get("imagenUrl", "")
    stock_producto = request.form.get("stock_producto", 0)

    file = request.files.get("imagen")
    imagen_final = imagen_manual if imagen_manual else "/imagenes/productos/Aksu Bolsa.png"

    if file and file.filename != "":
        filename = secure_filename(file.filename)
        path_completo = os.path.join(app.config["UPLOAD_FOLDER"], filename)
        file.save(path_completo)
        imagen_final = construir_url_imagen(filename)

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()

        query = """
            INSERT INTO productos 
            (nombre_prod, cantidad_caja, cantidad_display, precio_caja, tipo_prod, precio_unitario, imagen, stock_producto)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(
            query,
            (
                nombre_prod,
                cantidad_caja,
                cantidad_display,
                precio_caja,
                tipo_prod,
                precio_unitario,
                imagen_final,
                stock_producto,
            ),
        )
        conexion.commit()

        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Producto guardado correctamente en la BD"}), 201

    except Exception as e:
        print("Error en POST Productos:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Productos/<int:id_prod>", methods=["DELETE"])
@admin_required()
def eliminar_producto(id_prod):
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()
        cursor.execute("DELETE FROM promocion WHERE id_producto = %s", (id_prod,))
        cursor.execute("DELETE FROM productos WHERE id_productos = %s", (id_prod,))
        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Producto eliminado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- ENDPOINTS DE PROMOCIONES (OFERTAS VINCULADAS) ---
@app.route("/api/Promociones", methods=["GET"])
def obtener_promociones():
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        query = """
            SELECT 
                p.id_promocion AS id,
                p.descuento,
                p.fecha_ini,
                p.fecha_fin,
                p.stock_del_producto,
                p.id_producto,
                prod.nombre_prod AS titulo,
                prod.tipo_prod AS subtitle,
                prod.precio_unitario,
                prod.precio_caja AS precio_regular,
                prod.cantidad_caja,
                prod.cantidad_display,
                COALESCE(prod.imagen, '/imagenes/productos/Aksu Bolsa.png') AS imagenUrl,
                IF(p.fecha_fin IS NULL OR p.fecha_fin >= CURDATE(), 1, 0) AS activa
            FROM promocion p
            INNER JOIN productos prod ON p.id_producto = prod.id_productos
        """
        cursor.execute(query)
        promociones = cursor.fetchall()

        cursor.close()
        conexion.close()
        return jsonify(promociones), 200
    except Exception as e:
        print("Error en GET Promociones:", str(e))
        return jsonify([]), 200


@app.route("/api/Promociones", methods=["POST"])
@admin_required()
def crear_promocion():
    data = request.json
    id_producto = data.get("id_producto")
    porcentaje_descuento = float(data.get("porcentaje_descuento", 0))
    precio_original = float(data.get("precio_original", 0))
    fecha_ini = data.get("fecha_ini") or None
    fecha_fin = data.get("fecha_fin") or None
    stock = data.get("stock", 0)

    precio_descuento = round(precio_original * (1 - (porcentaje_descuento / 100)), 2)

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()

        query_promo = """
            INSERT INTO promocion (descuento, fecha_ini, fecha_fin, id_producto, stock_del_producto)
            VALUES (%s, COALESCE(%s, NOW()), %s, %s, %s)
        """
        cursor.execute(query_promo, (precio_descuento, fecha_ini, fecha_fin, id_producto, stock))

        conexion.commit()
        cursor.close()
        conexion.close()

        return jsonify({"mensaje": "Promoción registrada exitosamente"}), 201
    except Exception as e:
        print("Error al crear promoción:", str(e))
        return jsonify({"error": str(e)}), 500


# --- PUT: EDITAR PRODUCTO EXISTENTE ---
@app.route("/api/Productos/<int:id_prod>", methods=["PUT"])
@admin_required()
def actualizar_producto(id_prod):
    try:
        nombre_prod = request.form.get("nombre_prod")
        tipo_prod = request.form.get("tipo_prod", "General")
        precio_unitario = request.form.get("precio_unitario", 0)
        precio_caja = request.form.get("precio_caja", 0)
        cantidad_caja = request.form.get("cantidad_caja", 0)
        cantidad_display = request.form.get("cantidad_display", 0)
        imagen_manual = request.form.get("imagenUrl", "")
        stock_producto = request.form.get("stock_producto", 0)
        file = request.files.get("imagen")
        imagen_final = imagen_manual

        if file and file.filename != "":
            filename = secure_filename(file.filename)
            path_completo = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            file.save(path_completo)
            imagen_final = construir_url_imagen(filename)

        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()

        if imagen_final:
            query = """
                UPDATE productos 
                SET nombre_prod=%s, cantidad_caja=%s, cantidad_display=%s, precio_caja=%s, tipo_prod=%s, precio_unitario=%s, imagen=%s, stock_producto=%s
                WHERE id_productos=%s
            """
            cursor.execute(
                query,
                (
                    nombre_prod,
                    cantidad_caja,
                    cantidad_display,
                    precio_caja,
                    tipo_prod,
                    precio_unitario,
                    imagen_final,
                    stock_producto,
                    id_prod,
                ),
            )
        else:
            query = """
                UPDATE productos 
                SET nombre_prod=%s, cantidad_caja=%s, cantidad_display=%s, precio_caja=%s, tipo_prod=%s, precio_unitario=%s, stock_producto=%s
                WHERE id_productos=%s
            """
            cursor.execute(
                query,
                (
                    nombre_prod,
                    cantidad_caja,
                    cantidad_display,
                    precio_caja,
                    tipo_prod,
                    precio_unitario,
                    stock_producto,
                    id_prod,
                ),
            )

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Producto actualizado con éxito"}), 200

    except Exception as e:
        print("Error en PUT Productos:", str(e))
        return jsonify({"error": str(e)}), 500


# --- ELIMINAR PROMOCIÓN ---
@app.route("/api/Promociones/<int:id>", methods=["DELETE"])
@admin_required()
def eliminar_promocion(id):
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()
        cursor.execute("DELETE FROM promocion WHERE id_promocion = %s", (id,))
        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Promoción eliminada"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- RUTAS DEL CARRITO DE COMPRAS POR USUARIO ---
def obtener_o_crear_carrito(cursor, id_usuario):
    cursor.execute("SELECT id_carrito FROM carrito_de_compras WHERE id_usuario = %s", (id_usuario,))
    fila = cursor.fetchone()
    if fila:
        return fila["id_carrito"] if isinstance(fila, dict) else fila[0]
    cursor.execute("INSERT INTO carrito_de_compras (id_usuario) VALUES (%s)", (id_usuario,))
    return cursor.lastrowid


@app.route("/api/Carrito", methods=["GET"])
@jwt_required()
def obtener_carrito():
    id_usuario = get_jwt_identity()
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        query = """
            SELECT 
                cd.id_productos AS id_producto,
                p.nombre_prod AS nombre,
                cd.precio_unitario AS precio,
                cd.cantidad AS quantity,
                COALESCE(p.imagen, '/imagenes/productos/Aksu Bolsa.png') AS imagen
            FROM carrito_de_compras c
            INNER JOIN carrito_detalle cd ON c.id_carrito = cd.id_carrito
            INNER JOIN productos p ON cd.id_productos = p.id_productos
            WHERE c.id_usuario = %s
        """
        cursor.execute(query, (id_usuario,))
        items = cursor.fetchall()

        for item in items:
            item["precio"] = float(item["precio"])

        cursor.close()
        conexion.close()
        return jsonify(items), 200
    except Exception as e:
        print("Error en GET Carrito:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Carrito/agregar", methods=["POST"])
@jwt_required()
def agregar_al_carrito():
    id_usuario = get_jwt_identity()
    data = request.get_json()
    id_producto = data.get("id_producto")
    precio_unitario = float(data.get("precio", 0))

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        id_carrito = obtener_o_crear_carrito(cursor, id_usuario)

        cursor.execute(
            "SELECT id_detalle, cantidad FROM carrito_detalle WHERE id_carrito = %s AND id_productos = %s",
            (id_carrito, id_producto),
        )
        existente = cursor.fetchone()

        if existente:
            nueva_cant = existente["cantidad"] + 1
            cursor.execute(
                "UPDATE carrito_detalle SET cantidad = %s, precio_unitario = %s WHERE id_detalle = %s",
                (nueva_cant, precio_unitario, existente["id_detalle"]),
            )
        else:
            cursor.execute(
                "INSERT INTO carrito_detalle (id_carrito, id_productos, cantidad, precio_unitario) VALUES (%s, %s, 1, %s)",
                (id_carrito, id_producto, precio_unitario),
            )

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Producto guardado en carrito"}), 200
    except Exception as e:
        print("Error en POST Carrito:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Carrito/restar/<int:id_producto>", methods=["PUT"])
@jwt_required()
def restar_del_carrito(id_producto):
    id_usuario = get_jwt_identity()
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        id_carrito = obtener_o_crear_carrito(cursor, id_usuario)
        cursor.execute(
            "SELECT id_detalle, cantidad FROM carrito_detalle WHERE id_carrito = %s AND id_productos = %s",
            (id_carrito, id_producto),
        )
        existente = cursor.fetchone()

        if existente:
            if existente["cantidad"] <= 1:
                cursor.execute("DELETE FROM carrito_detalle WHERE id_detalle = %s", (existente["id_detalle"],))
            else:
                cursor.execute(
                    "UPDATE carrito_detalle SET cantidad = %s WHERE id_detalle = %s",
                    (existente["cantidad"] - 1, existente["id_detalle"]),
                )

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Cantidad actualizada"}), 200
    except Exception as e:
        print("Error en PUT Carrito:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Carrito/eliminar/<int:id_producto>", methods=["DELETE"])
@jwt_required()
def eliminar_item_carrito(id_producto):
    id_usuario = get_jwt_identity()
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        id_carrito = obtener_o_crear_carrito(cursor, id_usuario)
        cursor.execute(
            "DELETE FROM carrito_detalle WHERE id_carrito = %s AND id_productos = %s",
            (id_carrito, id_producto),
        )

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Producto eliminado del carrito"}), 200
    except Exception as e:
        print("Error en DELETE Carrito:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Carrito/vaciar", methods=["DELETE"])
@jwt_required()
def vaciar_carrito():
    id_usuario = get_jwt_identity()
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        id_carrito = obtener_o_crear_carrito(cursor, id_usuario)
        cursor.execute("DELETE FROM carrito_detalle WHERE id_carrito = %s", (id_carrito,))

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Carrito vaciado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- RUTAS DE PEDIDOS Y BACKUP ---
@app.route("/api/Pedidos", methods=["POST"])
@admin_required()
def registrar_pedido():
    id_usuario = get_jwt_identity()
    data = request.get_json()
    items = data.get("items", [])
    total = float(data.get("total", 0))

    if not items:
        return jsonify({"error": "El carrito está vacío"}), 400

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor()

        query_pedido = """
            INSERT INTO pedido (fecha_pedido, estado, total, id_usuario)
            VALUES (NOW(), 'pendiente', %s, %s)
        """
        cursor.execute(query_pedido, (total, id_usuario))
        id_pedido = cursor.lastrowid

        query_detalle = """
            INSERT INTO pedido_detalle (id_pedido, id_productos, cantidad, precio_unitario)
            VALUES (%s, %s, %s, %s)
        """
        for item in items:
            cursor.execute(
                query_detalle,
                (id_pedido, item["id_producto"], item["quantity"], item["precio"]),
            )

        conexion.commit()
        cursor.close()
        conexion.close()

        return jsonify({"mensaje": "Pedido registrado correctamente", "id_pedido": id_pedido}), 201
    except Exception as e:
        print("Error en POST Pedidos:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Pedidos", methods=["GET"])
@admin_required()
def obtener_pedidos():
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        query_pedidos = """
            SELECT 
                p.id_pedido,
                p.fecha_pedido,
                p.fecha_despacho,
                p.estado,
                p.total,
                u.nombres AS administrador
            FROM pedido p
            INNER JOIN usuario u ON p.id_usuario = u.id_usuario
            ORDER BY p.id_pedido DESC
        """
        cursor.execute(query_pedidos)
        pedidos = cursor.fetchall()

        for ped in pedidos:
            ped["total"] = float(ped["total"])
            ped["fecha_pedido"] = ped["fecha_pedido"].strftime("%d/%m/%Y %H:%M") if ped["fecha_pedido"] else ""
            ped["fecha_despacho"] = ped["fecha_despacho"].strftime("%d/%m/%Y %H:%M") if ped["fecha_despacho"] else None

            query_det = """
                SELECT 
                    pd.id_detalle_pedido,
                    pd.id_productos,
                    pr.nombre_prod AS nombre,
                    pd.cantidad,
                    pd.precio_unitario,
                    COALESCE(pr.imagen, '/imagenes/productos/Aksu Bolsa.png') AS imagen
                FROM pedido_detalle pd
                INNER JOIN productos pr ON pd.id_productos = pr.id_productos
                WHERE pd.id_pedido = %s
            """
            cursor.execute(query_det, (ped["id_pedido"],))
            detalles = cursor.fetchall()
            for d in detalles:
                d["precio_unitario"] = float(d["precio_unitario"])
            ped["detalles"] = detalles

        cursor.close()
        conexion.close()
        return jsonify(pedidos), 200
    except Exception as e:
        print("Error en GET Pedidos:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Backup/Descargar", methods=["GET"])
@admin_required()
def descargar_backup_manual():
    try:
        ruta_zip = generar_backup_zip()
        return send_file(ruta_zip, as_attachment=True)
    except Exception as e:
        return jsonify({"error": f"Error al generar backup: {str(e)}"}), 500


@app.route("/api/Pedidos/<int:id_pedido>/estado", methods=["PUT"])
@admin_required()
def actualizar_estado_pedido(id_pedido):
    data = request.get_json()
    nuevo_estado = data.get("estado")

    if nuevo_estado not in ["pendiente", "entregado"]:
        return jsonify({"error": "Estado no válido"}), 400

    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        # Verificar si el pedido ya fue entregado
        cursor.execute("SELECT estado FROM pedido WHERE id_pedido = %s", (id_pedido,))
        pedido_actual = cursor.fetchone()

        if not pedido_actual:
            cursor.close()
            conexion.close()
            return jsonify({"error": "Pedido no encontrado"}), 404

        if pedido_actual["estado"] == "entregado":
            cursor.close()
            conexion.close()
            return jsonify({"error": "Este pedido ya está entregado y confirmado; no se puede cambiar su estado."}), 400

        cursor.execute(
            "UPDATE pedido SET estado = 'entregado', fecha_despacho = NOW() WHERE id_pedido = %s",
            (id_pedido,),
        )

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Pedido confirmado como entregado"}), 200
    except Exception as e:
        print("Error en PUT Estado Pedido:", str(e))
        return jsonify({"error": str(e)}), 500


@app.route("/api/Pedidos/<int:id_pedido>", methods=["DELETE"])
@admin_required()
def eliminar_pedido(id_pedido):
    try:
        conexion = mysql.connector.connect(**db_config)
        cursor = conexion.cursor(dictionary=True)

        # Verificar que no esté entregado antes de borrar
        cursor.execute("SELECT estado FROM pedido WHERE id_pedido = %s", (id_pedido,))
        pedido_actual = cursor.fetchone()

        if not pedido_actual:
            cursor.close()
            conexion.close()
            return jsonify({"error": "Pedido no encontrado"}), 404

        if pedido_actual["estado"] == "entregado":
            cursor.close()
            conexion.close()
            return jsonify({"error": "No se puede eliminar un pedido que ya fue entregado."}), 400

        cursor.execute("DELETE FROM pedido_detalle WHERE id_pedido = %s", (id_pedido,))
        cursor.execute("DELETE FROM pedido WHERE id_pedido = %s", (id_pedido,))

        conexion.commit()
        cursor.close()
        conexion.close()
        return jsonify({"mensaje": "Pedido eliminado correctamente"}), 200
    except Exception as e:
        print("Error en DELETE Pedidos:", str(e))
        return jsonify({"error": str(e)}), 500

def iniciar_backup_automatico():
    zona_horaria = os.getenv("TZ", "America/La_Paz")
    scheduler = BackgroundScheduler(timezone=zona_horaria)
    # Se ejecuta todos los días a las 22:00 (10:00 PM hora de Bolivia)
    scheduler.add_job(func=generar_backup_zip, trigger="cron", hour=22, minute=0)
    scheduler.start()


# Arranca el programador tanto bajo Gunicorn (producción) como en ejecución local
modo_debug = os.getenv("FLASK_DEBUG", "True" if os.name == "nt" else "False").lower() == "true"
if not modo_debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true":
    iniciar_backup_automatico()

if __name__ == "__main__":
    puerto = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=puerto, debug=modo_debug)