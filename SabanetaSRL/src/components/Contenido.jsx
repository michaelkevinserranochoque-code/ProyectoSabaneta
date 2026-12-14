import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Contenido.css';

const FeatureSection = () => {
    const navigate = useNavigate();

    return (
        <div className="home-main-wrapper">
            {/* PANEL PRINCIPAL TIPO TARJETA CENTRADA */}
            <main className="home-panel-card">
                
                {/* 1. SECCIÓN HERO (TEXTO E IMAGEN HORMIGONADOS) */}
                <section className="hero-grid">
                    <div className="hero-text-content">
                        <span className="hero-badge">Sabaneta S.R.L. • Bolivia</span>
                        <h1 className="hero-titlee">
                            Los Mejores Dulces Importados a tu Alcance
                        </h1>
                        <p className="hero-description">
                            Líderes en la importación y distribución de golosinas de alta calidad desde China. 
                            Precios mayoristas competitivos y entrega eficiente a nivel nacional.
                        </p>
                        
                        <div className="hero-actions">
                            <button className="btn-hero-primary" onClick={() => navigate('/productos')}>
                                📦 Ver Catálogo Completo
                            </button>
                            <button className="btn-hero-secondary" onClick={() => navigate('/contactanos')}>
                                📲 Contáctanos
                            </button>
                        </div>
                    </div>

                    <div className="hero-image-box">
                        <img 
                            src="/imagenes/caramelosFondo.png" 
                            alt="Dulces Sabaneta" 
                            className="hero-img"
                        />
                        <div className="hero-img-tag">
                            ✨ Garantía de Calidad
                        </div>
                    </div>
                </section>

                {/* 2. REJILLA DE CARACTERÍSTICAS TIPO PANEL */}
                <section className="features-subgrid">
                    <div className="feature-mini-card">
                        <span className="feature-icon">🚢</span>
                        <div>
                            <h4>Importación Directa</h4>
                            <p>Golosinas exclusivas importadas directamente desde fábrica.</p>
                        </div>
                    </div>
                    <div className="feature-mini-card">
                        <span className="feature-icon">🚚</span>
                        <div>
                            <h4>Envíos Nacionales</h4>
                            <p>Despachos garantizados a los 9 departamentos de Bolivia.</p>
                        </div>
                    </div>
                    <div className="feature-mini-card">
                        <span className="feature-icon">💼</span>
                        <div>
                            <h4>Ventas al Por Mayor</h4>
                            <p>Precios especiales para comercios y distribuidores.</p>
                        </div>
                    </div>
                </section>
            </main>

            {/* 3. FOOTER PROFESIONAL DE NAVEGACIÓN Y REDES SOCIALES */}
            <footer className="home-footer-panel">
                <div className="footer-top-content">
                    <div className="footer-brand">
                        <h3>🍬 Sabaneta S.R.L.</h3>
                        <p>Importación y distribución mayorista de dulces en Bolivia. El Alto - La Paz.</p>
                    </div>

                    {/* REDES SOCIALES (FACEBOOK, WHATSAPP, TIKTOK, CORREO) */}
                    <div className="footer-social-wrapper">
                        <h4>Conéctate con Nosotros</h4>
                        <div className="social-icons-row">
                            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-btn facebook" title="Facebook">
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                </svg>
                            </a>
                            <a href="https://wa.me/59100000000" target="_blank" rel="noopener noreferrer" className="social-btn whatsapp" title="WhatsApp">
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.157 4.228 4.228-1.157z"/>
                                </svg>
                            </a>
                            <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className="social-btn tiktok" title="TikTok">
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-5.2-1.74 2.89 2.89 0 0 1 2.31-1.39h.09V9.11h-.09a6.34 6.34 0 1 0 6.34 6.34V8.62a8.28 8.28 0 0 0 4.84 1.55V6.72a4.85 4.85 0 0 1-1.07-.03z"/>
                                </svg>
                            </a>
                            <a href="mailto:contacto@sabanetasrl.com" className="social-btn email" title="Correo Electrónico">
                                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                                </svg>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom-rights">
                    <p>© {new Date().getFullYear()} Sabaneta S.R.L. Todos los derechos reservados. Villa Bolívar "D", El Alto - Bolivia.</p>
                </div>
            </footer>
        </div>
    );
};

export default FeatureSection;