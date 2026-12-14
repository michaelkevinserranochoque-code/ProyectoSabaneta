import React, { useState, useEffect } from 'react';
import { useCarrito } from './carritoContext.jsx';
import { useAuth } from '../Roles/AuthContext.jsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import './carrito.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Carrito = () => {
    const { cart, addToCart, removeFromCart, deleteFromCart, clearCart, total } = useCarrito();
    const { user, isAdmin, authFetch } = useAuth();

    const [mostrarResumen, setMostrarResumen] = useState(false);
    const [numeroWhatsapp, setNumeroWhatsapp] = useState('59170000000');
    const [registrandoPedido, setRegistrandoPedido] = useState(false);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/Configuracion`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.whatsapp) {
                        const limpio = data.whatsapp.replace(/\D/g, '');
                        setNumeroWhatsapp(limpio.startsWith('591') ? limpio : `591${limpio}`);
                    }
                }
            } catch (err) {
                console.error('Error al obtener configuración de WhatsApp:', err);
            }
        };
        fetchConfig();
    }, []);

    const totalCajas = cart.reduce((acc, item) => acc + item.quantity, 0);

    const formatearCodigoPedido = (id) => `SAB-${String(id).padStart(6, '0')}`;

    const obtenerMarcaTiempoArchivo = () => {
        const ahora = new Date();
        const yyyy = ahora.getFullYear();
        const mm = String(ahora.getMonth() + 1).padStart(2, '0');
        const dd = String(ahora.getDate()).padStart(2, '0');
        const hh = String(ahora.getHours()).padStart(2, '0');
        const min = String(ahora.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}_${hh}-${min}`;
    };

    // Botón 2 (Admin): Solo generar y descargar PDF de proforma (sin registrar en BD)
    const handleSoloDescargarPDF = () => {
        if (!isAdmin) return;

        const doc = new jsPDF();
        const fechaActual = new Date().toLocaleDateString('es-BO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        const nombreUsuario = user?.nombres || 'Administrador';

        doc.setFillColor(230, 57, 70);
        doc.rect(0, 0, 210, 34, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(19);
        doc.setFont('helvetica', 'bold');
        doc.text('IMPORTADORA SABANETA S.R.L.', 14, 16);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Proforma Comercial / Cotización', 14, 24);
        doc.text(`Fecha: ${fechaActual}`, 196, 20, { align: 'right' });

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(14, 40, 182, 22, 3, 3, 'FD');

        doc.setTextColor(15, 23, 42);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Emitido por:', 19, 49);
        doc.setFont('helvetica', 'normal');
        doc.text(`${nombreUsuario} (Administrador)`, 43, 49);

        doc.setFont('helvetica', 'bold');
        doc.text('Total de Cajas:', 19, 56);
        doc.setFont('helvetica', 'normal');
        doc.text(`${totalCajas} caja(s)`, 48, 56);

        const columnas = ['Cant.', 'Descripción del Producto', 'Precio Caja', 'Subtotal'];
        const filas = cart.map((item) => [
            `${item.quantity} caja(s)`,
            item.nombre,
            `${Number(item.precio).toFixed(2)} Bs`,
            `${(Number(item.precio) * item.quantity).toFixed(2)} Bs`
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
        doc.roundedRect(118, finalY - 5, 78, 15, 2, 2, 'FD');

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(230, 57, 70);
        doc.text(`TOTAL: ${total.toFixed(2)} Bs`, 191, finalY + 5, { align: 'right' });

        doc.save(`Proforma_Sabaneta_${obtenerMarcaTiempoArchivo()}.pdf`);
    };

    // Botón 3 (Admin): Registrar formalmente el pedido en MySQL y vaciar carrito
    const handleSoloRegistrarPedido = async () => {
        if (!isAdmin || registrandoPedido) return;
        setRegistrandoPedido(true);
        try {
            const res = await authFetch(`${API_BASE_URL}/api/Pedidos`, {
                method: 'POST',
                body: JSON.stringify({
                    items: cart,
                    total: total
                })
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'No se pudo registrar el pedido');
            }

            const codigoPedido = formatearCodigoPedido(data.id_pedido);
            await clearCart();
            setMostrarResumen(false);
            alert(`✅ Pedido ${codigoPedido} registrado correctamente en "Mis Pedidos" como Pendiente.`);
        } catch (err) {
            alert(`❌ Error: ${err.message}`);
        } finally {
            setRegistrandoPedido(false);
        }
    };

    // Acción exclusiva Cliente: Confirmar y enviar a WhatsApp de ventas
    const handleConfirmarYEnviarWhatsapp = async () => {
        if (isAdmin || registrandoPedido) return;
        setRegistrandoPedido(true);
        try {
            const nombreCliente = user?.nombres || 'Cliente';
            const listaProductosTexto = cart
                .map(
                    (item) =>
                        `• ${item.quantity} caja(s) de *${item.nombre}* (${Number(item.precio).toFixed(2)} Bs c/u) = *${(
                            item.precio * item.quantity
                        ).toFixed(2)} Bs*`
                )
                .join('\n');

            const mensaje =
                `¡Hola! Soy *${nombreCliente}*. Quisiera realizar el siguiente pedido desde la web de *Sabaneta S.R.L.* 🍬\n\n` +
                `📦 *Detalle de mi pedido:*\n${listaProductosTexto}\n\n` +
                `📊 *Total de cajas:* ${totalCajas}\n` +
                `💰 *TOTAL A PAGAR:* *${total.toFixed(2)} Bs*\n\n` +
                `Quedo atento para coordinar el pago y la entrega.`;

            const urlWhatsapp = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(mensaje)}`;

            await clearCart();
            setMostrarResumen(false);
            window.open(urlWhatsapp, '_blank', 'noopener,noreferrer');
        } catch (err) {
            alert(`❌ Error: ${err.message}`);
        } finally {
            setRegistrandoPedido(false);
        }
    };

    if (cart.length === 0 && !mostrarResumen) {
        return (
            <div className="cart-empty">
                <p>🛒 Tu carrito de compras está vacío.</p>
            </div>
        );
    }

    return (
        <div className="cart-container">
            <h2 className="cart-title">🛒 Mi Carrito de Compras</h2>

            <div className="cart-list">
                {cart.map((item) => (
                    <div className="cart-item" key={item.id_producto}>
                        <img
                            src={item.imagen || '/imagenes/productos/Aksu Bolsa.png'}
                            alt={item.nombre}
                            className="cart-item-img"
                        />

                        <div className="item-details">
                            <h3>{item.nombre}</h3>
                            <p className="item-price">Precio por caja: {Number(item.precio).toFixed(2)} Bs</p>
                        </div>

                        <div className="item-controls">
                            <button onClick={() => removeFromCart(item.id_producto)}>-</button>
                            <span>{item.quantity}</span>
                            <button onClick={() => addToCart(item)}>+</button>
                        </div>

                        <div className="item-subtotal">
                            {(Number(item.precio) * item.quantity).toFixed(2)} Bs
                        </div>

                        <button
                            className="delete-btn"
                            onClick={() => deleteFromCart(item.id_producto)}
                            title="Eliminar producto"
                        >
                            🗑️
                        </button>
                    </div>
                ))}
            </div>

            <div className="cart-footer">
                <div className="total-box">
                    <span>Total Estimado:</span>
                    <span className="total-amount">{total.toFixed(2)} Bs</span>
                </div>

                <button className="buy-button" onClick={() => setMostrarResumen(true)}>
                    {isAdmin ? '🧾 Revisar y Registrar Pedido' : '✅ Finalizar Compra'}
                </button>
            </div>

            {mostrarResumen && (
                <div className="receipt-modal-overlay" onClick={() => setMostrarResumen(false)}>
                    <div className="receipt-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="receipt-header">
                            <div>
                                <h3>IMPORTADORA SABANETA S.R.L.</h3>
                                <span className="receipt-subtitle">
                                    {isAdmin ? 'Gestión de Pedido Administrador' : 'Confirmación de Pedido'}
                                </span>
                            </div>
                            <button
                                className="receipt-close-x"
                                onClick={() => setMostrarResumen(false)}
                                title="Cerrar"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="receipt-client-info">
                            <div>
                                <span className="info-label">Usuario</span>
                                <strong>{user?.nombres || 'Cliente'}</strong>
                            </div>
                            <div className="text-right">
                                <span className="info-label">Fecha</span>
                                <strong>{new Date().toLocaleDateString('es-BO')}</strong>
                            </div>
                        </div>

                        <div className="receipt-table-wrapper">
                            <table className="receipt-table">
                                <thead>
                                    <tr>
                                        <th className="text-center">Cant.</th>
                                        <th>Producto</th>
                                        <th className="text-right">P. Caja</th>
                                        <th className="text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map((item) => (
                                        <tr key={item.id_producto}>
                                            <td className="text-center">
                                                <span className="qty-pill">{item.quantity}</span>
                                            </td>
                                            <td className="font-semibold">{item.nombre}</td>
                                            <td className="text-right">{Number(item.precio).toFixed(2)} Bs</td>
                                            <td className="text-right font-bold text-green">
                                                {(Number(item.precio) * item.quantity).toFixed(2)} Bs
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="receipt-total-bar">
                            <div className="total-cajas-info">
                                Total de cajas: <strong>{totalCajas}</strong>
                            </div>
                            <div className="total-monto-box">
                                <span>TOTAL A PAGAR:</span>
                                <span className="receipt-total-value">{total.toFixed(2)} Bs</span>
                            </div>
                        </div>

                        <div className="receipt-hint">
                            {isAdmin
                                ? '⚙️ Modo Administrador: Puedes descargar una proforma en PDF o registrar el pedido en tu historial del Dashboard.'
                                : '💡 Verifica que los productos y cantidades sean correctos. Al confirmar, te redirigiremos al WhatsApp de nuestro encargado de ventas.'}
                        </div>

                        <div className="receipt-actions">
                            {/* BOTÓN 1: SEGUIR EDITANDO */}
                            <button
                                className="btn-receipt-cancel"
                                onClick={() => setMostrarResumen(false)}
                                disabled={registrandoPedido}
                            >
                                ← Seguir editando
                            </button>

                            {isAdmin ? (
                                <>
                                    {/* BOTÓN 2 (ADMIN): SOLO DESCARGAR PDF */}
                                    <button
                                        className="btn-receipt-pdf"
                                        onClick={handleSoloDescargarPDF}
                                        disabled={registrandoPedido}
                                    >
                                        📄 Descargar PDF
                                    </button>

                                    {/* BOTÓN 3 (ADMIN): SOLO REGISTRAR PEDIDO */}
                                    <button
                                        className="btn-receipt-whatsapp"
                                        style={{ background: 'linear-gradient(135deg, #e63946 0%, #c1121f 100%)', boxShadow: '0 4px 14px rgba(230, 57, 70, 0.35)' }}
                                        onClick={handleSoloRegistrarPedido}
                                        disabled={registrandoPedido}
                                    >
                                        {registrandoPedido ? 'Registrando...' : '✅ Registrar Pedido'}
                                    </button>
                                </>
                            ) : (
                                <button
                                    className="btn-receipt-whatsapp"
                                    onClick={handleConfirmarYEnviarWhatsapp}
                                    disabled={registrandoPedido}
                                >
                                    💬 Confirmar y enviar a WhatsApp
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Carrito;