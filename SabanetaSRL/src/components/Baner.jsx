import React from 'react';
import { Link } from 'react-router-dom';
import './Baner.css';

const Baner = () => {
  return (
    <div className="hero-container">
      <div className="hero-content">
        
        {/* LOGO CON TAMAÑO FORZADO EN LÍNEA */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px', width: '100%' }}>
          <img 
            src="/imagenes/Logo Toty1.png" 
            alt="Logo Sabaneta" 
            style={{ 
              height: '240px',          /* 👈 Altura fija pequeña */
              maxHeight: '240px', 
              maxWidth: '240px', 
              width: 'auto', 
              objectFit: 'contain',
              display: 'block' 
            }}
          />
        </div>
        <span className="hero-welcome-badge">Importadora Sabaneta S.R.L.</span>
        <h1 className="hero-title">TOTY</h1>
        <p className="hero-subtitle">
          Tienda Online de Dulces & Golosinas Importadas 🍬
        </p>
        <Link to="/productos" className="main-button-link">
          <button className="main-button">
            🛒 Explorar Productos
          </button>
        </Link>
      </div>
    </div>
  );
};

export default Baner;