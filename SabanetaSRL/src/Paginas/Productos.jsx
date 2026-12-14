import React, { useState, useEffect } from 'react';
import { useAuth } from '../Roles/AuthContext.jsx';
import { useCarrito } from './carritoContext.jsx';
import { useNavigate } from 'react-router-dom';
import './Productos.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ProductosPage = () => {
    const { isAdmin } = useAuth(); 
    const { addToCart } = useCarrito();
    const navigate = useNavigate();

    const [mainProductVariations, setMainProductVariations] = useState([]);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [currentVariation, setCurrentVariation] = useState(null);
    const [busquedaCatalogo, setBusquedaCatalogo] = useState('');

    const [selectedImage, setSelectedImage] = useState(null);
    const [carouselIndex, setCarouselIndex] = useState(0);
    const ITEMS_PER_VIEW = 4;

    const parsePrice = (priceString) => {
        if (typeof priceString === 'number') return priceString;
        if (!priceString) return 0;
        return parseFloat(priceString.toString().replace(' Bs', '')) || 0;
    };

    useEffect(() => {
        const fetchCatalogoYPromos = async () => {
            try {
                const [resP, resPromo] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/Productos`),
                    fetch(`${API_BASE_URL}/api/Promociones`)
                ]);

                if (resP.ok) {
                    const dataProductos = await resP.json();
                    let dataPromos = [];
                    if (resPromo.ok) {
                        dataPromos = await resPromo.json();
                    }

                    const now = new Date();

                    const formateados = dataProductos.map(p => {
                        const promoActiva = dataPromos.find(pr => {
                            const idCoincide = String(pr.id_producto) === String(p.id_productos);
                            const iniStr = pr.fecha_ini ? pr.fecha_ini.replace(' GMT', '') : null;
                            const finStr = pr.fecha_fin ? pr.fecha_fin.replace(' GMT', '') : null;

                            const fechaIniValida = !iniStr || new Date(iniStr) <= now;
                            const fechaFinValida = !finStr || new Date(finStr) >= now;

                            return idCoincide && fechaIniValida && fechaFinValida;
                        });

                        const precioReg = parseFloat(p.precio_caja) || 0;
                        const precioUnit = parseFloat(p.precio_unitario) || 0;
                        let precioFinal = precioReg;
                        let tienePromo = false;
                        let porcentaje = 0;

                        if (promoActiva) {
                            tienePromo = true;
                            const porcDB = parseFloat(promoActiva.porcentaje_descuento);
                            const descDB = parseFloat(promoActiva.descuento);

                            if (!isNaN(porcDB) && porcDB > 0) {
                                porcentaje = porcDB;
                                precioFinal = precioReg - (precioReg * (porcentaje / 100));
                            } else if (!isNaN(descDB) && descDB > 0 && descDB < precioReg) {
                                precioFinal = descDB;
                                porcentaje = Math.round(((precioReg - precioFinal) / precioReg) * 100);
                            }
                        }

                        return {
                            id: p.id_productos,
                            title: p.nombre_prod,
                            subtitle: p.tipo_prod || 'Dulce Importado',
                            precioUnitario: precioUnit,
                            precioRegular: precioReg,
                            precioFinal: isNaN(precioFinal) ? precioReg : precioFinal,
                            price: `${(isNaN(precioFinal) ? precioReg : precioFinal).toFixed(2)} Bs`,
                            cantidadCaja: p.cantidad_caja || 0,
                            cantidadDisplay: p.cantidad_display || 0,
                            stockProducto: p.stock_producto || 0,
                            src: p.imagen || '/imagenes/productos/Aksu Bolsa.png',
                            imagenUrl: p.imagen || '/imagenes/productos/Aksu Bolsa.png',
                            enPromo: tienePromo,
                            porcentajeDescuento: porcentaje
                        };
                    });

                    setMainProductVariations(formateados);
                    setRelatedProducts(formateados);
                    if (formateados.length > 0) {
                        setCurrentVariation(formateados[0]);
                    }
                }
            } catch (err) {
                console.error("Error al cargar el catálogo y promociones:", err);
            }
        };

        fetchCatalogoYPromos();
    }, [isAdmin]);

    // Filtrado en tiempo real para la grilla de productos
    const productosFiltrados = relatedProducts.filter((product) => {
        const termino = busquedaCatalogo.toLowerCase().trim();
        if (!termino) return true;
        return (
            (product.title || '').toLowerCase().includes(termino) ||
            (product.subtitle || '').toLowerCase().includes(termino)
        );
    });

    const totalItems = mainProductVariations.length;
    const maxIndex = Math.max(0, totalItems - ITEMS_PER_VIEW);

    const handleNext = () => setCarouselIndex((prev) => Math.min(prev + 1, maxIndex));
    const handlePrev = () => setCarouselIndex((prev) => Math.max(prev - 1, 0));

    const handleAddToCart = async (product) => {
        const productToCart = {
            id_producto: product.id, 
            nombre: product.title,
            precio: product.precioFinal || parsePrice(product.price),
            imagen: product.src || product.imagenUrl
        };
        const agregado = await addToCart(productToCart);
        if (agregado) {
            alert(`¡${productToCart.nombre} agregado al carrito!`);
        }
    };

    const openModal = (imageSrc) => setSelectedImage(imageSrc);
    const closeModal = () => setSelectedImage(null);

    if (!currentVariation) {
        return (
            <div className="productos-page-container">
                <p className="loading-catalog-msg">Cargando catálogo de productos...</p>
            </div>
        );
    }

    return (
        <div className="productos-page-container">
            
            {/* SECCIÓN PRINCIPAL DESTACADA */}
            <section className="main-product-section">
                
                {/* LADO IZQUIERDO: VISOR E IMÁGENES */}
                <div className="product-image-area">
                    <div className="product-main-card">
                        {currentVariation.enPromo && currentVariation.porcentajeDescuento > 0 ? (
                            <span className="product-badge">
                                🔥 En promoción {currentVariation.porcentajeDescuento}% de descuento
                            </span>
                        ) : (
                            <span className="product-badge">Destacado</span>
                        )}

                        <img
                            src={currentVariation.src || currentVariation.imagenUrl} 
                            alt={currentVariation.title}
                            className="product-main-img clickable"
                            onClick={() => openModal(currentVariation.src || currentVariation.imagenUrl)}
                        />
                    </div>
                    
                    {/* CARRUSEL DE MINIATURAS */}
                    <div className="product-thumbnails-wrapper">
                        <button 
                            className="carousel-btn prev" 
                            onClick={handlePrev} 
                            disabled={carouselIndex === 0}
                        >
                            &#10094;
                        </button>
                        
                        <div className="product-thumbnails-carousel">
                            <div 
                                className="product-thumbnails-track" 
                                style={{ transform: `translateX(-${carouselIndex * 85}px)` }}
                            >
                                {mainProductVariations.map((product) => (
                                    <div
                                        key={product.id} 
                                        className={`thumbnail-item ${currentVariation.id === product.id ? 'active' : ''}`}
                                        onClick={() => setCurrentVariation(product)} 
                                    >
                                        <img src={product.src || product.imagenUrl} alt={product.title} />
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <button 
                            className="carousel-btn next" 
                            onClick={handleNext} 
                            disabled={carouselIndex >= maxIndex}
                        >
                            &#10095;
                        </button>
                    </div>
                </div>
                
                {/* LADO DERECHO: DETALLES DEL PRODUCTO */}
                <div className="product-details-card">
                    <span className="product-subtitle-tag">{currentVariation.subtitle}</span>
                    <h1 className="product-title">{currentVariation.title}</h1>
                    
                    <div className="product-price-box">
                        {currentVariation.enPromo && currentVariation.porcentajeDescuento > 0 ? (
                            <div className="promo-price-stack">
                                <span className="price-regular-strike">
                                    Bs. {currentVariation.precioRegular.toFixed(2)}
                                </span>
                                <span className="product-price promo-active-price">
                                    Bs. {currentVariation.precioFinal.toFixed(2)}
                                </span>
                            </div>
                        ) : (
                            <span className="product-price">
                                Precio por caja: {currentVariation.precioRegular.toFixed(2)} Bs
                            </span>
                        )}
                    </div>
                    
                    {/* CAJA DE ESPECIFICACIONES CON ÍCONOS */}
                    <div className="product-specs-grid">
                        <div className="spec-item">
                            <span className="spec-label">🏷️ Precio Unitario:</span>
                            <span className="spec-value price-green">{currentVariation.precioUnitario.toFixed(2)} Bs</span>
                        </div>
                        <div className="spec-item">
                            <span className="spec-label">📦 Precio Caja:</span>
                            <span className="spec-value price-green">{currentVariation.precioRegular.toFixed(2)} Bs</span>
                        </div>
                        <div className="spec-item">
                            <span className="spec-label">📦 Cant. por Caja:</span>
                            <span className="spec-value">{currentVariation.cantidadCaja} u.</span>
                        </div>
                        <div className="spec-item">
                            <span className="spec-label">🍬 Cant. por Display:</span>
                            <span className="spec-value">{currentVariation.cantidadDisplay} u.</span>
                        </div>
                        <div className="spec-item spec-full">
                            <span className="spec-label">📊 Stock Disponible:</span>
                            <span className={`spec-value ${currentVariation.stockProducto > 10 ? 'price-green' : 'stock-alert'}`}>
                                {currentVariation.stockProducto} Cajas
                            </span>
                        </div>
                    </div>
                    
                    <div className="product-actions-group">
                        <button className="btn-add-cart" onClick={() => handleAddToCart(currentVariation)}>
                            🛒 Agregar al carrito
                        </button>
                        
                        {isAdmin && (
                            <button className="btn-admin-shortcut" onClick={() => navigate('/admin-dashboard')}>
                                ⚙️ Panel Admin
                            </button>
                        )}
                    </div>
                </div>
            </section>

            <div className="section-divider">
                <span>Catálogo General</span>
            </div>

            {/* GRILLA DE PRODUCTOS CON BARRA DE BÚSQUEDA */}
            <section className="related-section">
                <h2 className="related-products-title">Nuestra Selección de Dulces</h2>

                {/* BARRA DE BÚSQUEDA INSTANTÁNEA */}
                <div style={{
                    maxWidth: '520px',
                    margin: '0 auto 2rem auto',
                    position: 'relative',
                    padding: '0 0.5rem'
                }}>
                    <input
                        type="text"
                        value={busquedaCatalogo}
                        onChange={(e) => setBusquedaCatalogo(e.target.value)}
                        placeholder="🔍 Buscar dulce por nombre o variante..."
                        style={{
                            width: '100%',
                            padding: '0.85rem 2.6rem 0.85rem 1.25rem',
                            borderRadius: '999px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: '0.95rem',
                            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
                            outline: 'none',
                            boxSizing: 'border-box'
                        }}
                    />
                    {busquedaCatalogo && (
                        <button
                            type="button"
                            onClick={() => setBusquedaCatalogo('')}
                            title="Limpiar búsqueda"
                            style={{
                                position: 'absolute',
                                right: '20px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                background: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                borderRadius: '50%',
                                width: '26px',
                                height: '26px',
                                color: '#475569',
                                fontSize: '1rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            &times;
                        </button>
                    )}
                </div>

                {productosFiltrados.length === 0 ? (
                    <div style={{
                        textAlign: 'center',
                        padding: '2.5rem 1rem',
                        background: '#ffffff',
                        borderRadius: '14px',
                        border: '1px solid #cbd5e1',
                        color: '#64748b',
                        maxWidth: '520px',
                        margin: '0 auto'
                    }}>
                        No se encontraron productos que coincidan con <strong>"{busquedaCatalogo}"</strong>.
                    </div>
                ) : (
                    <div className="related-products-grid">
                        {productosFiltrados.map((product, index) => (
                            <div className="catalog-pro-card" key={product.id || index}>
                                
                                {/* CABECERA COMPACTA CON MINIATURA CLICABLE Y TÍTULO */}
                                <div className="catalog-pro-header">
                                    <div 
                                        className="catalog-pro-thumb-box" 
                                        onClick={() => openModal(product.src || product.imagenUrl)}
                                        title="Clic para ampliar imagen"
                                    >
                                        <img 
                                            src={product.src || product.imagenUrl} 
                                            alt={product.title} 
                                            className="catalog-pro-thumb" 
                                        />
                                    </div>
                                    <div className="catalog-pro-title-area">
                                        <h3 className="catalog-pro-name">{product.title}</h3>
                                        <p className="catalog-pro-variant">
                                            Tipo / Variante: {product.subtitle}
                                        </p>
                                        {product.enPromo && product.porcentajeDescuento > 0 && (
                                            <span className="catalog-pro-promo-pill">
                                                🔥 En promoción {product.porcentajeDescuento}% de descuento
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* CAJA GRIS DE DETALLES CON ÍCONOS */}
                                <div className="catalog-pro-details-box">
                                    <div className="detail-cell">
                                        <strong>🏷️ Precio Unitario:</strong>
                                        <span className="detail-price-green">{product.precioUnitario.toFixed(2)} Bs</span>
                                    </div>
                                    <div className="detail-cell">
                                        <strong>📦 Precio Caja:</strong>
                                        {product.enPromo && product.porcentajeDescuento > 0 ? (
                                            <div className="detail-promo-prices">
                                                <span className="detail-price-strike">{product.precioRegular.toFixed(2)} Bs</span>
                                                <span className="detail-price-green">{product.precioFinal.toFixed(2)} Bs</span>
                                            </div>
                                        ) : (
                                            <span className="detail-price-green">{product.precioRegular.toFixed(2)} Bs</span>
                                        )}
                                    </div>
                                    <div className="detail-cell">
                                        <strong>📦 Cant. por Caja:</strong>
                                        <span>{product.cantidadCaja} u.</span>
                                    </div>
                                    <div className="detail-cell">
                                        <strong>🍬 Cant. por Display:</strong>
                                        <span>{product.cantidadDisplay} u.</span>
                                    </div>
                                    <div className="detail-cell detail-cell-full">
                                        <strong>📊 Stock Disponible:</strong>
                                        <span className={product.stockProducto > 10 ? 'detail-price-green' : 'detail-stock-low'}>
                                            {product.stockProducto} Cajas
                                        </span>
                                    </div>
                                </div>

                                {/* PIE DE TARJETA CON ACCIÓN DE COMPRA */}
                                <div className="catalog-pro-footer">
                                    <button 
                                        className="btn-catalog-view" 
                                        onClick={() => openModal(product.src || product.imagenUrl)}
                                    >
                                        🔍 Ver
                                    </button>
                                    <button 
                                        className="btn-catalog-add" 
                                        onClick={() => handleAddToCart(product)}
                                    >
                                        🛒 Agregar al carrito
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* MODAL DE AMPLIFICACIÓN */}
            {selectedImage && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <button className="modal-close-btn" onClick={closeModal}>&times;</button>
                        <img src={selectedImage} alt="Vista ampliada" className="modal-image" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductosPage;