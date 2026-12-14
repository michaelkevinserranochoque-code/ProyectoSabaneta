import React from 'react';
// Importamos tus secciones de contenido de dulces
import FeatureSection from '../components/Contenido'; // La sección normal (Texto Izq / Imagen Der)
//import FeatureSectionReverse from '../components/Contenido2'; // La sección invertida (Imagen Izq / Texto Der)
// Nota: También podrías necesitar importar el CSS si no se cargó globalmente
// import '../components/Contenido.css'; 
import Baner from '../components/Baner'

const HomePage = () => {
  return (
    <div className="home-page-container" style={{padding: '0px'}}>
      <FeatureSection /> 
    </div>
  );
};

export default HomePage;