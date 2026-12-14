// src/components/FeatureSectionReverse.jsx

import React from 'react';
// Importa el mismo CSS, ya que contendrá la clase para la inversión
import './Contenido.css'; 

const FeatureSectionReverse = () => {
  
  // URL para la imagen de la sección invertida (usa otra URL para distinguirlas)
  const invertedImageUrl = '/imagenes/otra_imagen.jpg'; 

  // Define el contenido de la columna de texto/botones
  const textContent = (
    <div className="feature-text"> 
      <h2 className="feature-heading">Encabezado</h2>
      <p className="feature-subtitle">
        Un subtítulo para esta sección, tan largo o tan corto como quieras.
      </p>
      <button className="primary-button">
        Botón
      </button>
      <button className="secondary-button">
        Botón secundario
      </button>
    </div>
  );

  // Define el contenido de la columna de la imagen
  const imageContent = (
    <div className="feature-image-wrapper">
      <img 
        src='/imagenes/dulces fondo.jpg'
        alt="Imagen de producto invertida" 
        className="feature-image"
      />
    </div>
  );

  return (
    // Usa una clase específica 'feature-container-reverse' que contendrá la regla de inversión
    <div className="feature-container-reverse">
      
      {/* 1. Imagen a la izquierda (Primer elemento) */}
      {imageContent}
      
      {/* 2. Texto a la derecha (Segundo elemento) */}
      {textContent}
      
    </div>
  );
};

export default FeatureSectionReverse;