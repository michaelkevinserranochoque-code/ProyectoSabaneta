import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import HeroSection from './components/header';
import Login from './Paginas/Login';
import HomePage from './Paginas/Principal';           
import ProductosPage from './Paginas/Productos';     
import PromocionesPage from './Paginas/carrito.jsx'; 
import ContactanosPage from './Paginas/Contactanos'; 
import Registro from './Paginas/Registro';
import { AuthProvider, useAuth } from './Roles/AuthContext.jsx'; // <-- Importamos useAuth aquí
import DashboardAdmin from './Paginas/DashboardAdmin.jsx';
import { CarritoProvider } from './Paginas/carritoContext.jsx'; 

import './App.css';

// Componente guardia directo aquí mismo (sin archivos extra)
const RutaAdmin = ({ children }) => {
  const { authToken, isAdmin } = useAuth();
  if (!authToken) return <Navigate to="/Login" replace />;
  if (!isAdmin) return <Navigate to="/Principal" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter> 
      <AuthProvider>
        <CarritoProvider>
          <div className="App">
            <HeroSection /> 
            
            <Routes>
              <Route path="/Login" element={<Login />} />
              <Route path="/login" element={<Login />} />
              <Route path="/Registro" element={<Registro />} /> 
              <Route path="/registro" element={<Registro />} />
              <Route path="/Principal" element={<HomePage />} />
              <Route path="/productos" element={<ProductosPage />} />
              <Route path="/carrito" element={<PromocionesPage />} />
              <Route path="/contactanos" element={<ContactanosPage />} />
              
              {/* Ruta protegida */}
              <Route 
                path="/admin-dashboard" 
                element={
                  <RutaAdmin>
                    <DashboardAdmin />
                  </RutaAdmin>
                } 
              />
              
              <Route path="/" element={<HomePage />} /> 
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </CarritoProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;