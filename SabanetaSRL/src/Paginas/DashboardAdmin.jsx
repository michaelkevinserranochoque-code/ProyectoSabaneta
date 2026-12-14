import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../Roles/AuthContext.jsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import './DashboardAdmin.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const DashboardAdmin = () => {
    const { authFetch } = useAuth();
    const [activeTab, setActiveTab] = useState('productos');
    const [productos, setProductos] = useState([]);
    const [promociones, setPromociones] = useState([]);
    const [archivoImagen, setArchivoImagen] = useState(null);
    const [editingProdId, setEditingProdId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Estados de configuración WhatsApp
    const [whatsappVentas, setWhatsappVentas] = useState('');
    const [guardandoWhatsapp, setGuardandoWhatsapp] = useState(false);

    // Estados de Pedidos del Administrador
    const [pedidosAdmin, setPedidosAdmin] = useState([]);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

    // Estados de búsqueda y filtros en tiempo real
    const [busquedaProd, setBusquedaProd] = useState('');
    const [busquedaPedido, setBusquedaPedido] = useState('');
    const [filtroEstadoPedido, setFiltroEstadoPedido] = useState('todos');

    const formatearCodigo = (id) => `SAB-${String(id).padStart(6, '0')}`;

    const obtenerMarcaTiempoArchivo = () => {
        const ahora = new Date();
        const yyyy = ahora.getFullYear();
        const mm = String(ahora.getMonth() + 1).padStart(2, '0');
        const dd = String(ahora.getDate()).padStart(2, '0');
        const hh = String(ahora.getHours()).padStart(2, '0');
        const min = String(ahora.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}_${hh}-${min}`;
    };
    const descargarBackup = async () => {
    try {
        const res = await authFetch(`${API_BASE_URL}/api/Backup/Descargar`);
        if (!res.ok) throw new Error('No se pudo generar el respaldo');
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup_sabaneta_${new Date().toISOString().slice(0, 10)}.zip`;
        a.click();
        window.URL.revokeObjectURL(url);
    } catch (err) {
    console.error("Error real del backup:", err);
    alert(`Error al descargar el respaldo: ${err.message}`);
  }
    };
    // Filtrado en tiempo real de Productos
    const productosFiltrados = productos.filter((p) => {
        const texto = busquedaProd.toLowerCase().trim();
        if (!texto) return true;
        return (
            (p.nombre_prod || '').toLowerCase().includes(texto) ||
            (p.tipo_prod || '').toLowerCase().includes(texto)
        );
    });

    // Filtrado en tiempo real de Pedidos (por código, fecha, producto o estado)
    const pedidosFiltrados = pedidosAdmin.filter((ped) => {
        const coincideEstado =
            filtroEstadoPedido === 'todos' || ped.estado === filtroEstadoPedido;
        if (!coincideEstado) return false;

        const texto = busquedaPedido.toLowerCase().trim();
        if (!texto) return true;

        const codigo = formatearCodigo(ped.id_pedido).toLowerCase();
        const fecha = (ped.fecha_pedido || '').toLowerCase();
        const contieneProducto = (ped.detalles || []).some((d) =>
            (d.nombre || '').toLowerCase().includes(texto)
        );

        return codigo.includes(texto) || fecha.includes(texto) || contieneProducto;
    });

    // Volver a descargar el PDF de cualquier pedido desde Mis Pedidos
  const handleEliminarPedido = async (e, pedido) => {
    if (e) e.stopPropagation();

    if (pedido.estado === 'entregado') {
        alert('Este pedido ya fue entregado y confirmado, no se puede eliminar.');
        return;
    }

    const codigoPedido = formatearCodigo(pedido.id_pedido);
    const confirmar = window.confirm(`¿Estás seguro de eliminar el pedido ${codigoPedido}? Esta acción no se puede deshacer.`);
    if (!confirmar) return;

    try {
        const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
        const response = await authFetch(`${baseUrl}/api/Pedidos/${pedido.id_pedido}`, {
            method: 'DELETE',
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'No se pudo eliminar el pedido');
        }

        setPedidosAdmin((prev) => prev.filter((p) => p.id_pedido !== pedido.id_pedido));

        if (pedidoSeleccionado?.id_pedido === pedido.id_pedido) {
            setPedidoSeleccionado(null);
        }
    } catch (error) {
        console.error('Error al eliminar pedido:', error);
        alert(error.message || 'Ocurrió un error al eliminar el pedido.');
    }
};
    const handleDescargarPDFPedido = (e, pedido) => {
        if (e) e.stopPropagation();

        const codigoPedido = formatearCodigo(pedido.id_pedido);
        const doc = new jsPDF();
        const detalles = pedido.detalles || [];
        const totalCajas = detalles.reduce((acc, item) => acc + Number(item.cantidad), 0);

        doc.setFillColor(230, 57, 70);
        doc.rect(0, 0, 210, 34, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(19);
        doc.setFont('helvetica', 'bold');
        doc.text('IMPORTADORA SABANETA S.R.L.', 14, 16);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Nota de Pedido / Proforma Comercial', 14, 24);
        doc.setFont('helvetica', 'bold');
        doc.text(`N° Pedido: ${codigoPedido}`, 196, 15, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(`Fecha Pedido: ${pedido.fecha_pedido}`, 196, 23, { align: 'right' });

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(14, 40, 182, 22, 3, 3, 'FD');

        doc.setTextColor(15, 23, 42);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Registrado por:', 19, 49);
        doc.setFont('helvetica', 'normal');
        doc.text(`${pedido.administrador || 'Administrador'} (Administrador)`, 48, 49);

        doc.setFont('helvetica', 'bold');
        doc.text('Total de Cajas:', 19, 56);
        doc.setFont('helvetica', 'normal');
        doc.text(`${totalCajas} caja(s)  |  Estado: ${pedido.estado.toUpperCase()}`, 48, 56);

        const columnas = ['Cant.', 'Descripción del Producto', 'Precio Caja', 'Subtotal'];
        const filas = detalles.map((item) => [
            `${item.cantidad} caja(s)`,
            item.nombre,
            `${Number(item.precio_unitario).toFixed(2)} Bs`,
            `${(Number(item.precio_unitario) * item.cantidad).toFixed(2)} Bs`
        ]);

        autoTable(doc, {
            startY: 68,
            head: [columnas],
            body: filas,
            theme: 'striped',
            headStyles: {
                fillColor: [15, 23, 42],
                textColor: [255, 255, 255],
                fontStyle: 'bold',
                halign: 'center'
            },
            columnStyles: {
                0: { halign: 'center', cellWidth: 28 },
                1: { halign: 'left' },
                2: { halign: 'right', cellWidth: 36 },
                3: { halign: 'right', cellWidth: 36, fontStyle: 'bold' }
            },
            styles: { fontSize: 10, cellPadding: 4.5 }
        });

        const finalY = doc.lastAutoTable.finalY + 10;
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(118, finalY - 5, 78, 15, 2,
             2, 'FD');

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(230, 57, 70);
        doc.text(`TOTAL: ${Number(pedido.total).toFixed(2)} Bs`, 191, finalY + 5, { align: 'right' });

        doc.save(`Pedido_${codigoPedido}_${obtenerMarcaTiempoArchivo()}.pdf`);
    };

    // Cargar el número actual de WhatsApp al abrir el panel
    useEffect(() => {
        const cargarWhatsapp = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/Configuracion`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.whatsapp) setWhatsappVentas(data.whatsapp);
                }
            } catch (err) {
                console.error('Error al cargar WhatsApp:', err);
            }
        };
        cargarWhatsapp();
    }, []);

    // Cargar pedidos registrados por el Administrador
    const cargarPedidos = useCallback(async () => {
        try {
            const res = await authFetch(`${API_BASE_URL}/api/Pedidos`);
            if (res.ok) {
                const data = await res.json();
                setPedidosAdmin(data);
            }
        } catch (err) {
            console.error('Error al cargar pedidos:', err);
        }
    }, [authFetch]);

    // Cambiar estado del pedido (pendiente <-> entregado)
    const handleCambiarEstadoPedido = async (e, id_pedido, nuevoEstado) => {
        e.stopPropagation();
        try {
            const res = await authFetch(`${API_BASE_URL}/api/Pedidos/${id_pedido}/estado`, {
                method: 'PUT',
                body: JSON.stringify({ estado: nuevoEstado })
            });
            if (res.ok) {
                await cargarPedidos();
                if (pedidoSeleccionado && pedidoSeleccionado.id_pedido === id_pedido) {
                    setPedidoSeleccionado(prev => ({
                        ...prev,
                        estado: nuevoEstado,
                        fecha_despacho: nuevoEstado === 'entregado' ? 'Actualizado hoy' : null
                    }));
                }
            } else {
                alert('❌ No se pudo actualizar el estado del pedido.');
            }
        } catch (err) {
            console.error('Error al actualizar estado:', err);
        }
    };

    // Guardar o cambiar el número de WhatsApp en MySQL
    const handleGuardarWhatsapp = async (e) => {
        e.preventDefault();
        if (!whatsappVentas.trim()) return;
        setGuardandoWhatsapp(true);
        try {
            const res = await authFetch(`${API_BASE_URL}/api/ActualizarConfig`, {
                method: 'POST',
                body: JSON.stringify({
                    clave: 'whatsapp',
                    valor: whatsappVentas.trim()
                })
            });
            if (res.ok) {
                alert('✅ Número de WhatsApp de ventas actualizado correctamente.');
            } else {
                alert('❌ No se pudo actualizar el número.');
            }
        } catch (err) {
            console.error(err);
            alert('Error de conexión con el servidor.');
        } finally {
            setGuardandoWhatsapp(false);
        }
    };

    // Formulario de Producto
    const [prodForm, setProdForm] = useState({
        nombre_prod: '',
        tipo_prod: '',
        precio_unitario: '',
        precio_caja: '',
        cantidad_caja: '',
        cantidad_display: '',
        stock_producto: ''
    });

    // Formulario de Promoción
    const [promoForm, setPromoForm] = useState({
        id_producto: '',
        porcentaje_descuento: '',
        fecha_ini: '',
        fecha_fin: '',
        stock: ''
    });

    const cargarDatos = async () => {
        try {
            const [resP, resPromo] = await Promise.all([
                fetch(`${API_BASE_URL}/api/Productos`),
                fetch(`${API_BASE_URL}/api/Promociones`)
            ]);
            if (resP.ok) setProductos(await resP.json());
            if (resPromo.ok) setPromociones(await resPromo.json());
        } catch (err) {
            console.error('Error al cargar catálogo:', err);
        }
    };

    useEffect(() => {
        cargarDatos();
        cargarPedidos();
    }, [cargarPedidos]);

    const resetProdForm = () => {
        setProdForm({
            nombre_prod: '',
            tipo_prod: '',
            precio_unitario: '',
            precio_caja: '',
            cantidad_caja: '',
            cantidad_display: '',
            stock_producto: ''
        });
        setArchivoImagen(null);
        setEditingProdId(null);
    };

    // Guardar (Crear o Editar Producto)
    const handleGuardarProducto = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        const url = editingProdId 
            ? `${API_BASE_URL}/api/Productos/${editingProdId}` 
            : `${API_BASE_URL}/api/Productos`;
        const method = editingProdId ? 'PUT' : 'POST';

        const formData = new FormData();
        formData.append('nombre_prod', prodForm.nombre_prod);
        formData.append('tipo_prod', prodForm.tipo_prod);
        formData.append('precio_unitario', prodForm.precio_unitario);
        formData.append('precio_caja', prodForm.precio_caja);
        formData.append('cantidad_caja', prodForm.cantidad_caja);
        formData.append('cantidad_display', prodForm.cantidad_display);
        formData.append('stock_producto', prodForm.stock_producto);

        if (archivoImagen) {
            formData.append('imagen', archivoImagen);
        }
        try {
            const res = await authFetch(url, { method, body: formData });
            if (res.ok) {
                alert(editingProdId ? '¡Producto actualizado con éxito!' : '¡Producto registrado en el catálogo!');
                resetProdForm();
                cargarDatos();
            } else {
                const errData = await res.json().catch(() => ({}));
                alert(errData.error || 'Error al procesar la solicitud.');
            }
        } catch (err) {
            alert(err.message || 'Error de comunicación con el servidor.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Crear Promoción sobre un Producto Existente
    const handleCrearPromocion = async (e) => {
        e.preventDefault();
        const prodSeleccionado = productos.find(p => p.id_productos === parseInt(promoForm.id_producto));
        if (!prodSeleccionado) return alert('Selecciona un producto del catálogo.');

        setIsSubmitting(true);
        const payload = {
            id_producto: promoForm.id_producto,
            porcentaje_descuento: promoForm.porcentaje_descuento,
            precio_original: prodSeleccionado.precio_caja,
            fecha_ini: promoForm.fecha_ini,
            fecha_fin: promoForm.fecha_fin,
            stock: promoForm.stock
        };

        try {
            const res = await authFetch(`${API_BASE_URL}/api/Promociones`, {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                alert('¡Promoción activada para este producto!');
                setPromoForm({ id_producto: '', porcentaje_descuento: '', fecha_ini: '', fecha_fin: '', stock: '' });
                cargarDatos();
            } else {
                const errData = await res.json().catch(() => ({}));
                alert(errData.error || 'No se pudo aplicar la promoción.');
            }
        } catch (err) {
            alert(err.message || 'Error al aplicar promoción.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Eliminar Promoción
    const handleDeletePromocion = async (id_promo) => {
        if (!window.confirm('¿Deseas quitar esta promoción?')) return;
        try {
            const res = await authFetch(`${API_BASE_URL}/api/Promociones/${id_promo}`, { method: 'DELETE' });
            if (res.ok) {
                alert('Promoción eliminada.');
                cargarDatos();
            } else {
                alert('No tienes permisos para eliminar esta promoción.');
            }
        } catch (err) {
            alert(err.message || 'Error al eliminar promoción.');
        }
    };

    // Cargar datos en el formulario para editar producto
    const handleStartEdit = (prod) => {
        setEditingProdId(prod.id_productos);
        setProdForm({
            nombre_prod: prod.nombre_prod || '',
            tipo_prod: prod.tipo_prod || '',
            precio_unitario: prod.precio_unitario || '',
            precio_caja: prod.precio_caja || '',
            cantidad_caja: prod.cantidad_caja || '',
            cantidad_display: prod.cantidad_display || '',
            stock_producto: prod.stock_producto || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Eliminar producto
    const handleDeleteProducto = async (id_prod) => {
        if (!window.confirm('¿Seguro que deseas eliminar este producto del catálogo?')) return;

        try {
            const res = await authFetch(`${API_BASE_URL}/api/Productos/${id_prod}`, { method: 'DELETE' });
            if (res.ok) {
                alert('Producto eliminado correctamente.');
                cargarDatos();
            }
        } catch {
            alert('Error al intentar eliminar.');
        }
    };

    return (
        <div className="dashboard-container">
            <h1 className="dashboard-title">🍬 Panel Admin - Importadora Sabaneta</h1>

            {/* BARRA DE PESTAÑAS SEPARADAS */}
            <div className="dashboard-tabs">
                <button 
                    className={`tab-btn ${activeTab === 'productos' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('productos')}
                >
                    📦 Catálogo de Productos
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'promociones' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('promociones')}
                >
                    🏷️ Aplicar Promoción / Descuento
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'pedidos' ? 'active' : ''}`} 
                    onClick={() => {
                        setActiveTab('pedidos');
                        cargarPedidos();
                    }}
                >
                    📋 Mis Pedidos ({pedidosAdmin.length})
                </button>
            </div>

            {/* PESTAÑA 1: CATALOGO DE PRODUCTOS */}
            {activeTab === 'productos' && (
                <div className="tab-content">
                    <section className="admin-card">
                        <h2>{editingProdId ? '✏️ Modificar Producto' : '➕ Registrar Nuevo Producto'}</h2>
                        <form onSubmit={handleGuardarProducto}>
                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Nombre del Producto:</label>
                                    <input 
                                        type="text" 
                                        value={prodForm.nombre_prod} 
                                        onChange={e => setProdForm({...prodForm, nombre_prod: e.target.value})} 
                                        required 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Tipo / Variante:</label>
                                    <input 
                                        type="text" 
                                        value={prodForm.tipo_prod} 
                                        onChange={e => setProdForm({...prodForm, tipo_prod: e.target.value})} 
                                    />
                                </div>
                            </div>

                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Precio Unitario (Bs):</label>
                                    <input 
                                        type="number" 
                                        step="0.01" 
                                        value={prodForm.precio_unitario} 
                                        onChange={e => setProdForm({...prodForm, precio_unitario: e.target.value})} 
                                        required 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Precio Caja (Bs):</label>
                                    <input 
                                        type="number" 
                                        step="0.01" 
                                        value={prodForm.precio_caja} 
                                        onChange={e => setProdForm({...prodForm, precio_caja: e.target.value})} 
                                        required 
                                    />
                                </div>
                            </div>

                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Cantidad en Caja:</label>
                                    <input 
                                        type="number" 
                                        value={prodForm.cantidad_caja} 
                                        onChange={e => setProdForm({...prodForm, cantidad_caja: e.target.value})} 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Cantidad en Display:</label>
                                    <input 
                                        type="number" 
                                        value={prodForm.cantidad_display} 
                                        onChange={e => setProdForm({...prodForm, cantidad_display: e.target.value})} 
                                    />
                                </div>
                            </div>

                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>📁 Subir Nueva Imagen:</label>
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={e => setArchivoImagen(e.target.files[0])} 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Stock de Cajas:</label>
                                    <input 
                                        type="number" 
                                        value={prodForm.stock_producto} 
                                        onChange={e => setProdForm({...prodForm, stock_producto: e.target.value})} 
                                    />
                                </div>
                            </div>

                            <div className="form-actions">
                                {editingProdId && (
                                    <button type="button" className="btn-secondary" onClick={resetProdForm}>
                                        Cancelar Edición
                                    </button>
                                )}
                                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                    {isSubmitting ? 'Guardando...' : (editingProdId ? 'Guardar Cambios' : 'Registrar Producto')}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* SECCIÓN REGISTRO COMPLETO DE PRODUCTOS CON BARRA DE BÚSQUEDA */}
                    <section className="admin-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.2rem' }}>
                            <h2 style={{ margin: 0 }}>📋 Registro Completo de Productos ({productosFiltrados.length})</h2>
                            
                            <div style={{ position: 'relative', flex: '1', maxWidth: '360px', minWidth: '240px' }}>
                                <input
                                    type="text"
                                    value={busquedaProd}
                                    onChange={(e) => setBusquedaProd(e.target.value)}
                                    placeholder="🔍 Buscar producto por nombre o tipo..."
                                    style={{
                                        width: '100%',
                                        padding: '0.65rem 2.2rem 0.65rem 0.95rem',
                                        borderRadius: '10px',
                                        border: '1px solid #cbd5e1',
                                        background: '#f8fafc',
                                        color: '#0f172a',
                                        fontSize: '0.9rem',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                />
                                {busquedaProd && (
                                    <button
                                        type="button"
                                        onClick={() => setBusquedaProd('')}
                                        title="Limpiar búsqueda"
                                        style={{
                                            position: 'absolute',
                                            right: '8px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            color: '#64748b',
                                            fontSize: '1.1rem',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        &times;
                                    </button>
                                )}
                            </div>
                        </div>

                        {productosFiltrados.length === 0 ? (
                            <p style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem 0' }}>
                                No se encontraron productos que coincidan con "{busquedaProd}".
                            </p>
                        ) : (
                            <div className="promos-grid">
                                {productosFiltrados.map((p) => (
                                    <div key={p.id_productos} className="product-record-card">
                                        <div className="product-record-header">
                                            <img src={p.imagen || '/imagenes/productos/Aksu Bolsa.png'} alt={p.nombre_prod} className="product-record-thumb" />
                                            <div className="product-record-title">
                                                <h3>{p.nombre_prod}</h3>
                                                <p className="product-variant-tag">
                                                    Tipo / Variante: {p.tipo_prod || 'Sin especificar'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="product-details-box">
                                            <div><strong>🏷️ Precio Unitario:</strong> <span className="price-highlight">{p.precio_unitario} Bs</span></div>
                                            <div><strong>📦 Precio Caja:</strong> <span className="price-highlight">{p.precio_caja ? `${p.precio_caja} Bs` : 'N/A'}</span></div>
                                            <div><strong>📦 Cant. por Caja:</strong> {p.cantidad_caja || 0} u.</div>
                                            <div><strong>🍬 Cant. por Display:</strong> {p.cantidad_display || 0} u.</div>
                                            <div className="stock-full-row">
                                                <strong>📊 Stock Disponible:</strong>{' '}
                                                <span className={p.stock_producto > 10 ? 'stock-ok' : 'stock-low'}>
                                                    {p.stock_producto || 0} Cajas
                                                </span>
                                            </div>
                                        </div>

                                        <div className="promo-actions-btns">
                                            <button className="btn-sm btn-edit" onClick={() => handleStartEdit(p)}>
                                                ✏️ Editar
                                            </button>
                                            <button className="btn-sm btn-delete" onClick={() => handleDeleteProducto(p.id_productos)}>
                                                🗑️ Eliminar
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            )}

            {/* PESTAÑA 2: GESTIÓN DE PROMOCIONES */}
            {activeTab === 'promociones' && (
                <div className="tab-content">
                    <section className="admin-card">
                        <h2>🏷️ Aplicar Descuento a Producto Existente</h2>
                        <form onSubmit={handleCrearPromocion}>
                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Seleccionar Producto del Catálogo:</label>
                                    <select 
                                        value={promoForm.id_producto} 
                                        onChange={e => setPromoForm({...promoForm, id_producto: e.target.value})} 
                                        required
                                    >
                                        <option value="">-- Elija un producto --</option>
                                        {productos.map(p => (
                                            <option key={p.id_productos} value={p.id_productos}>
                                                {p.nombre_prod} (Precio Regular: {p.precio_caja} Bs)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Porcentaje de Descuento:</label>
                                    <input 
                                        type="number" 
                                        min="1" 
                                        max="90" 
                                        placeholder="Ej: 15"
                                        value={promoForm.porcentaje_descuento} 
                                        onChange={e => setPromoForm({...promoForm, porcentaje_descuento: e.target.value})} 
                                        required 
                                    />
                                </div>
                            </div>

                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Fecha Inicio Promoción:</label>
                                    <input 
                                        type="datetime-local" 
                                        value={promoForm.fecha_ini || ''} 
                                        onChange={e => setPromoForm({...promoForm, fecha_ini: e.target.value})} 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Fecha Vencimiento Oferta:</label>
                                    <input 
                                        type="datetime-local" 
                                        value={promoForm.fecha_fin || ''} 
                                        onChange={e => setPromoForm({...promoForm, fecha_fin: e.target.value})} 
                                    />
                                </div>
                            </div>

                            <div className="form-grid-2">
                                <div className="form-group">
                                    <label>Stock en Promoción:</label>
                                    <input 
                                        type="number" 
                                        placeholder="Stock de cajas en promocion"
                                        value={promoForm.stock} 
                                        onChange={e => setPromoForm({...promoForm, stock: e.target.value})} 
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-actions">
                                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                    {isSubmitting ? 'Guardando...' : 'Lanzar Promoción'}
                                </button>
                            </div>
                        </form>
                    </section>

                    <div className="admin-config-card" style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '14px',
                        padding: '1.4rem',
                        marginBottom: '1.8rem',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)'
                    }}>
                        <h3 style={{ margin: '0 0 0.4rem 0', color: '#0f172a', fontSize: '1.15rem' }}>
                            📱 Número de WhatsApp para Pedidos (Ventas)
                        </h3>
                        <p style={{ margin: '0 0 1rem 0', color: '#475569', fontSize: '0.88rem' }}>
                            A este número llegarán los pedidos que los clientes confirmen desde el carrito. Incluye el código de país (ej. 59171234567).
                        </p>
                        <form onSubmit={handleGuardarWhatsapp} style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                value={whatsappVentas}
                                onChange={(e) => setWhatsappVentas(e.target.value)}
                                placeholder="Ej: 59171234567"
                                required
                                style={{
                                    flex: '1',
                                    minWidth: '220px',
                                    padding: '0.65rem 0.9rem',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '0.95rem'
                                }}
                            />
                            <button
                                type="submit"
                                disabled={guardandoWhatsapp}
                                style={{
                                    background: '#16a34a',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '0.65rem 1.3rem',
                                    borderRadius: '8px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                {guardandoWhatsapp ? 'Guardando...' : '💾 Guardar Número'}
                            </button>
                        </form>
                    </div>

                    <section className="admin-card">
                        <h2>🔥 Promociones Activas ({promociones.length})</h2>
                        <div className="promos-grid">
                            {promociones.map((pr) => (
                                <div key={pr.id} className="promo-item-card">
                                    <img src={pr.imagenUrl || '/imagenes/productos/Aksu Bolsa.png'} alt={pr.titulo} className="promo-thumb" />
                                    <div className="promo-info">
                                        <h3>{pr.titulo}</h3>
                                        <p className="promo-regular-price">
                                            Precio Reg: {pr.precio_regular} Bs
                                        </p>
                                        <p className="promo-offer-price">
                                            Precio Oferta: {pr.descuento} Bs
                                        </p>
                                        <p className="promo-stock-text">
                                            Stock: {pr.stock_del_producto} u.
                                        </p>
                                        {pr.fecha_fin && (
                                            <p className="promo-expiry-text">
                                                Vence: {new Date(pr.fecha_fin.replace(' GMT', '')).toLocaleString('es-BO', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    hour12: true
                                                })}
                                            </p>
                                        )}
                                    </div>
                                    <div className="promo-actions-btns">
                                        <button className="btn-sm btn-delete" onClick={() => handleDeletePromocion(pr.id)}>
                                            🗑️ Eliminar Promoción
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}

            {/* PESTAÑA 3: MIS PEDIDOS REGISTRADOS CON BÚSQUEDA Y FILTRO */}
            {activeTab === 'pedidos' && (
                <div className="tab-content">
                    <section className="admin-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>📦 Mis Pedidos Registrados ({pedidosFiltrados.length})</h2>
                                <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.88rem' }}>
                                    Haz clic sobre cualquier pedido de la lista para ver el detalle completo, cambiar su estado o descargar su PDF.
                                </p>
                            </div>

                            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', flex: '1', justifyContent: 'flex-end', minWidth: '280px' }}>
                                <div style={{ position: 'relative', flex: '1', maxWidth: '300px', minWidth: '200px' }}>
                                    <input
                                        type="text"
                                        value={busquedaPedido}
                                        onChange={(e) => setBusquedaPedido(e.target.value)}
                                        placeholder="🔍 Buscar SAB-000001, fecha o dulce..."
                                        style={{
                                            width: '100%',
                                            padding: '0.6rem 2rem 0.6rem 0.9rem',
                                            borderRadius: '10px',
                                            border: '1px solid #cbd5e1',
                                            background: '#f8fafc',
                                            color: '#0f172a',
                                            fontSize: '0.88rem',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                    {busquedaPedido && (
                                        <button
                                            type="button"
                                            onClick={() => setBusquedaPedido('')}
                                            style={{
                                                position: 'absolute',
                                                right: '8px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                background: 'none',
                                                border: 'none',
                                                color: '#64748b',
                                                fontSize: '1.1rem',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            &times;
                                        </button>
                                    )}
                                </div>

                                <select
                                    value={filtroEstadoPedido}
                                    onChange={(e) => setFiltroEstadoPedido(e.target.value)}
                                    style={{
                                        padding: '0.6rem 0.85rem',
                                        borderRadius: '10px',
                                        border: '1px solid #cbd5e1',
                                        background: '#f8fafc',
                                        color: '#0f172a',
                                        fontWeight: '600',
                                        fontSize: '0.88rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="todos">Todos los estados</option>
                                    <option value="pendiente">⏳ Pendientes</option>
                                    <option value="entregado">✅ Entregados</option>
                                </select>
                                
                            </div>
                        </div>

                        {pedidosFiltrados.length === 0 ? (
                            <p style={{ color: '#64748b', textAlign: 'center', padding: '2rem 0' }}>
                                {pedidosAdmin.length === 0
                                    ? 'Aún no hay pedidos registrados desde el carrito del administrador.'
                                    : 'No se encontraron pedidos con esos criterios de búsqueda.'}
                            </p>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                                    <thead>
                                        <tr style={{ background: '#0f172a', color: '#ffffff', textAlign: 'left' }}>
                                            <th style={{ padding: '0.8rem 1rem' }}>Código</th>
                                            <th style={{ padding: '0.8rem 1rem' }}>Fecha Registro</th>
                                            <th style={{ padding: '0.8rem 1rem' }}>Fecha Despacho</th>
                                            <th style={{ padding: '0.8rem 1rem' }}>Total</th>
                                            <th style={{ padding: '0.8rem 1rem' }}>Estado</th>
                                            <th style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>PDF</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pedidosFiltrados.map((ped) => (
                                            <tr
                                                key={ped.id_pedido}
                                                onClick={() => setPedidoSeleccionado(ped)}
                                                style={{
                                                    borderBottom: '1px solid #e2e8f0',
                                                    cursor: 'pointer',
                                                    transition: 'background 0.15s'
                                                }}
                                                onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                                                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                            >
                                                <td style={{ padding: '0.85rem 1rem', fontWeight: '800', color: '#e63946' }}>
                                                    {formatearCodigo(ped.id_pedido)}
                                                </td>
                                                <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                                                    {ped.fecha_pedido}
                                                </td>
                                                <td style={{ padding: '0.85rem 1rem', color: '#64748b' }}>
                                                    {ped.fecha_despacho || 'Sin despachar'}
                                                </td>
                                                <td style={{ padding: '0.85rem 1rem', fontWeight: '800', color: '#16a34a' }}>
                                                    {Number(ped.total).toFixed(2)} Bs
                                                </td>
                                                <td style={{ padding: '0.85rem 1rem' }}>
                                                    <select
                                                        value={ped.estado}
                                                        disabled={ped.estado === 'entregado'}
                                                        onClick={(e) => e.stopPropagation()}
                                                        onChange={(e) => handleCambiarEstadoPedido(e, ped.id_pedido, e.target.value)} 
                                                        title={
                                                            ped.estado === 'entregado'
                                                                ? 'Pedido confirmado (no se puede modificar)'
                                                                : 'Cambiar estado del pedido'
                                                        }
                                                        style={{
                                                            backgroundColor: ped.estado === 'entregado' ? '#dcfce7' : '#fef3c7',
                                                            color: ped.estado === 'entregado' ? '#166534' : '#92400e',
                                                            border: ped.estado === 'entregado' ? '1.5px solid #22c55e' : '1.5px solid #f59e0b',
                                                            padding: '0.35rem 0.7rem',
                                                            borderRadius: '9999px',
                                                            fontSize: '0.8rem',
                                                            fontWeight: '700',
                                                            cursor: ped.estado === 'entregado' ? 'not-allowed' : 'pointer',
                                                            opacity: 1,
                                                            outline: 'none'
                                                        }}
                                                    >
                                                        <option value="pendiente" style={{ backgroundColor: '#ffffff', color: '#92400e', fontWeight: '700' }}>
                                                            ⏳ Pendiente
                                                        </option>
                                                        <option value="entregado" style={{ backgroundColor: '#ffffff', color: '#166534', fontWeight: '700' }}>
                                                            ✅ Entregado
                                                        </option>
                                                    </select>
                                                </td>
                                                <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDescargarPDFPedido(e, ped)}
                                                        title="Descargar PDF del pedido"
                                                        style={{
                                                            background: '#1e293b',
                                                            color: '#ffffff',
                                                            border: 'none',
                                                            padding: '0.4rem 0.75rem',
                                                            borderRadius: '6px',
                                                            fontSize: '0.8rem',
                                                            fontWeight: '700',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        📄 PDF
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={ped.estado === 'entregado'}
                                                        onClick={(e) => handleEliminarPedido(e, ped)}
                                                        title={
                                                            ped.estado === 'entregado'
                                                                ? 'No se puede eliminar un pedido entregado'
                                                                : 'Eliminar pedido'
                                                        }
                                                        style={{
                                                            background: ped.estado === 'entregado' ? '#a5f19e' : '#dc3545',
                                                            color: '#ffffff',
                                                            border: 'none',
                                                            padding: '0.4rem 0.75rem',
                                                            borderRadius: '6px',
                                                            fontSize: '0.8rem',
                                                            fontWeight: '700',
                                                            cursor: ped.estado === 'entregado' ? 'not-allowed' : 'pointer',
                                                            opacity: ped.estado === 'entregado' ? 0.65 : 1,
                                                            marginLeft: '8px'
                                                        }}
                                                    >
                                                        {ped.estado === 'entregado' ? '🔒 Confirmado' : '🗑️ Eliminar'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            )}

            {/* VENTANA EMERGENTE CON EL DETALLADO COMPLETO DEL PEDIDO */}
            {pedidoSeleccionado && (
                <div
                    onClick={() => setPedidoSeleccionado(null)}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        background: 'rgba(15, 23, 42, 0.75)',
                        backdropFilter: 'blur(4px)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: 2500,
                        padding: '1rem'
                    }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            background: '#ffffff',
                            borderRadius: '16px',
                            borderTop: '6px solid #e63946',
                            width: '100%',
                            maxWidth: '580px',
                            padding: '1.8rem',
                            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)'
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <div>
                                <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>
                                    Detalle del Pedido {formatearCodigo(pedidoSeleccionado.id_pedido)}
                                </h3>
                                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                    Registrado el {pedidoSeleccionado.fecha_pedido}
                                </span>
                            </div>
                            <button
                                onClick={() => setPedidoSeleccionado(null)}
                                style={{
                                    background: '#f1f5f9',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '50%',
                                    width: '32px',
                                    height: '32px',
                                    fontSize: '1.2rem',
                                    cursor: 'pointer'
                                }}
                            >
                                &times;
                            </button>
                        </div>

                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            marginBottom: '1rem',
                            fontSize: '0.88rem'
                        }}>
                            <span><strong>Admin:</strong> {pedidoSeleccionado.administrador}</span>
                            <span>
                                <strong>Estado:</strong>{' '}
                                <span style={{
                                    color: pedidoSeleccionado.estado === 'entregado' ? '#16a34a' : '#d97706',
                                    fontWeight: '800',
                                    textTransform: 'uppercase'
                                }}>
                                    {pedidoSeleccionado.estado}
                                </span>
                            </span>
                        </div>

                        <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '10px', marginBottom: '1rem' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                                <thead>
                                    <tr style={{ background: '#0f172a', color: '#ffffff' }}>
                                        <th style={{ padding: '0.6rem', textAlign: 'center' }}>Cant.</th>
                                        <th style={{ padding: '0.6rem', textAlign: 'left' }}>Producto</th>
                                        <th style={{ padding: '0.6rem', textAlign: 'right' }}>P. Caja</th>
                                        <th style={{ padding: '0.6rem', textAlign: 'right' }}>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pedidoSeleccionado.detalles?.map((item) => (
                                        <tr key={item.id_detalle_pedido} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                            <td style={{ padding: '0.6rem', textAlign: 'center', fontWeight: '800' }}>
                                                {item.cantidad}
                                            </td>
                                            <td style={{ padding: '0.6rem', fontWeight: '600', color: '#1e293b' }}>
                                                {item.nombre}
                                            </td>
                                            <td style={{ padding: '0.6rem', textAlign: 'right' }}>
                                                {Number(item.precio_unitario).toFixed(2)} Bs
                                            </td>
                                            <td style={{ padding: '0.6rem', textAlign: 'right', fontWeight: '800', color: '#16a34a' }}>
                                                {(item.cantidad * item.precio_unitario).toFixed(2)} Bs
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: '#f1f5f9',
                            padding: '0.85rem 1.1rem',
                            borderRadius: '10px',
                            marginBottom: '1rem'
                        }}>
                            <span style={{ fontWeight: '700', color: '#334155' }}>TOTAL DEL PEDIDO:</span>
                            <span style={{ fontSize: '1.35rem', fontWeight: '900', color: '#e63946' }}>
                                {Number(pedidoSeleccionado.total).toFixed(2)} Bs
                            </span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.7rem' }}>
                            <button
                                onClick={(e) => handleDescargarPDFPedido(e, pedidoSeleccionado)}
                                style={{
                                    background: '#e63946',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '0.65rem 1.2rem',
                                    borderRadius: '8px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                📄 Descargar PDF
                            </button>

                            <button
                                onClick={() => setPedidoSeleccionado(null)}
                                style={{
                                    background: '#1e293b',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '0.65rem 1.4rem',
                                    borderRadius: '8px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                Cerrar Detalle
                            </button>
                            
                        </div>
                    </div>
                </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button
                    onClick={descargarBackup}
                    style={{
                        background: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                        padding: '0.75rem 1.4rem',
                        borderRadius: '8px',
                        fontWeight: '700',
                        cursor: 'pointer'
                    }}
                >
                    💾 Descargar Backup Completo (.ZIP)
                </button>
            </div>
        </div>
    );
};

export default DashboardAdmin;