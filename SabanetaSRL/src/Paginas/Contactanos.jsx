import React from 'react';
import './Contactanos.css';

const ContactanosPage = () => {
  return (
    <div className="contact-container">
      {/* Encabezado Principal */}
      <header className="contact-header">
        <h1 className="contact-title">SABANETA S.R.L.</h1>
        <p className="contact-tagline">
          Importación y Distribución de Dulces en Bolivia 🍬
        </p>
      </header>

      {/* Rejilla de Misión, Visión e Historia */}
      <div className="info-grid-2">
        <section className="contact-card">
          <h2>🎯 Nuestra Misión y Visión</h2>
          <div className="card-block">
            <h3>Visión</h3>
            <p>
              Ser la empresa líder en la importación y distribución de dulces en Bolivia, reconocida por su calidad, variedad y excelente servicio al cliente.
            </p>
          </div>
          <div className="card-block">
            <h3>Misión</h3>
            <p>
              Ofrecer a nuestros clientes productos dulces de alta calidad importados de China, satisfaciendo sus necesidades y expectativas con precios competitivos y una red de distribución eficiente en los principales departamentos de Bolivia.
            </p>
          </div>
        </section>

        <section className="contact-card">
          <h2>📜 Nuestra Historia</h2>
          <p className="history-text">
            La empresa <strong>Sabaneta S.R.L.</strong> fue fundada por <em>Danitza Zeballos Quinteros</em>, <em>Jorge Luis Quispe Chuquimia</em> y <em>Abraham Mamani Yujra</em> en el municipio de El Alto del departamento de La Paz del Estado Plurinacional de Bolivia, el <strong>13 de enero de 2023</strong>.
          </p>
          <div className="location-box">
            <h4>📍 Ubicación Central</h4>
            <p>
              Ciudad de El Alto, Zona Villa Bolívar “D”, calle 108-Téllez Ross, Nº 779.
            </p>
          </div>
        </section>
      </div>

      {/* Sección de Valores Institucionales */}
      <section className="contact-card full-width-card">
        <h2>⭐ Valores Institucionales</h2>
        <div className="values-grid">
          <div className="value-item">
            <span className="value-icon">💎</span>
            <h4>Calidad</h4>
            <p>Garantizar productos de alta calidad en todos nuestros procesos.</p>
          </div>
          <div className="value-item">
            <span className="value-icon">🤝</span>
            <h4>Compromiso</h4>
            <p>Mantener relaciones de confianza con clientes y proveedores.</p>
          </div>
          <div className="value-item">
            <span className="value-icon">💡</span>
            <h4>Innovación</h4>
            <p>Buscar constantemente nuevos productos y mejores estrategias.</p>
          </div>
          <div className="value-item">
            <span className="value-icon">🛡️</span>
            <h4>Responsabilidad</h4>
            <p>Cumplir con las normativas de comercio y distribución.</p>
          </div>
          <div className="value-item">
            <span className="value-icon">👥</span>
            <h4>Trabajo en Equipo</h4>
            <p>Promover una cultura colaborativa en nuestras operaciones.</p>
          </div>
        </div>
      </section>

      {/* Sección de Redes Sociales y Contacto Directo */}
      <section className="contact-card social-section">
        <h2>📲 Conéctate con Nosotros</h2>
        <p className="social-intro">
          Haz clic en cualquiera de nuestras canales oficiales para comunicarte con nuestro equipo comercial:
        </p>

        <div className="social-grid">
          {/* Facebook */}
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noopener noreferrer"
            className="social-card facebook"
          >
            <div className="social-icon-wrapper">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </div>
            <div className="social-info">
              <h3>Facebook</h3>
              <span>/SabanetaBolivia</span>
            </div>
          </a>

          {/* TikTok */}
          <a
            href="https://tiktok.com"
            target="_blank"
            rel="noopener noreferrer"
            className="social-card tiktok"
          >
            <div className="social-icon-wrapper">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-5.2-1.74 2.89 2.89 0 0 1 2.31-1.39h.09V9.11h-.09a6.34 6.34 0 1 0 6.34 6.34V8.62a8.28 8.28 0 0 0 4.84 1.55V6.72a4.85 4.85 0 0 1-1.07-.03z"/>
              </svg>
            </div>
            <div className="social-info">
              <h3>TikTok</h3>
              <span>@SabanetaSRL</span>
            </div>
          </a>

          {/* WhatsApp */}
          <a
            href="https://wa.me/59100000000"
            target="_blank"
            rel="noopener noreferrer"
            className="social-card whatsapp"
          >
            <div className="social-icon-wrapper">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.157 4.228 4.228-1.157z"/>
              </svg>
            </div>
            <div className="social-info">
              <h3>WhatsApp</h3>
              <span>+591 Contacto Directo</span>
            </div>
          </a>

          {/* Correo Electrónico */}
          <a
            href="mailto:contacto@sabanetasrl.com"
            className="social-card email"
          >
            <div className="social-icon-wrapper">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
              </svg>
            </div>
            <div className="social-info">
              <h3>Correo Electrónico</h3>
              <span>contacto@sabanetasrl.com</span>
            </div>
          </a>
        </div>
      </section>

      {/* Pie de página */}
      <footer className="contact-footer">
        <p>© {new Date().getFullYear()} Sabaneta S.R.L. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
};

export default ContactanosPage;