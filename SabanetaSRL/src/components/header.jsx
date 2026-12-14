import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../Roles/AuthContext.jsx'; 
import './Header.css'; 

const HeroSection = () => {
    const { user, logout, isAdmin } = useAuth(); 
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        logout(); 
        setMenuOpen(false);
        navigate('/Principal'); 
    };
    
    const getDisplayName = () => {
        if (!user) return '';
        if (user.rol === 'administrador') {
            return `Admin: ${user.nombres || 'Wilson'}`;
        }
        return user.nombres || user.correo;
    };

    const isActive = (path) => location.pathname === path;

    return (
        <header className="main-navbar-header">
            <div className="navbar-container">
                {/* LOGO DE LA EMPRESA */}
                <Link to="/Principal" className="navbar-logo-link" onClick={() => setMenuOpen(false)}>
                    <img 
                        src="/imagenes/Toty1.png" 
                        alt="Sabaneta SRL Logo" 
                        className="navbar-logo-img" 
                    />
                    <span className="navbar-brand-name">SABANETA S.R.L.</span>
                </Link>

                {/* BOTÓN HAMBURGUESA PARA MÓVILES */}
                <button 
                    className={`mobile-toggle-btn ${menuOpen ? 'open' : ''}`}
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Abrir menú"
                >
                    <span className="hamburger-bar"></span>
                    <span className="hamburger-bar"></span>
                    <span className="hamburger-bar"></span>
                </button>
                
                {/* ENLACES DE NAVEGACIÓN */}
                <nav className={`navbar-nav-links ${menuOpen ? 'show-mobile' : ''}`}>
                    {isAdmin && (
                        <Link 
                            to="/admin-dashboard" 
                            className={`nav-item admin-badge-link ${isActive('/admin-dashboard') ? 'active' : ''}`}
                            onClick={() => setMenuOpen(false)}
                        >
                            Panel de Administrador
                        </Link>
                    )}

                    <Link 
                        to="/productos" 
                        className={`nav-item ${isActive('/productos') ? 'active' : ''}`}
                        onClick={() => setMenuOpen(false)}
                    >
                        Productos
                    </Link>

                    <Link 
                        to="/contactanos" 
                        className={`nav-item ${isActive('/contactanos') ? 'active' : ''}`}
                        onClick={() => setMenuOpen(false)}
                    >
                        Contáctanos
                    </Link>

                    <Link 
                        to="/carrito" 
                        className={`nav-item ${isActive('/carrito') ? 'active' : ''}`}
                        onClick={() => setMenuOpen(false)}
                    >
                        Carrito de productos
                    </Link>
                    
                    {/* BLOQUE DE AUTENTICACIÓN */}
                    {user ? (
                        <div className="nav-user-profile">
                            <span className={`user-badge ${user.rol === 'administrador' ? 'admin' : ''}`}>
                                {getDisplayName()}
                            </span>
                            <button className="btn-nav-logout" onClick={handleLogout}>
                                Cerrar Sesión
                            </button>
                        </div>
                    ) : (
                        <Link to="/Login" className="btn-nav-login-link" onClick={() => setMenuOpen(false)}>
                            <button className="btn-nav-login">Iniciar Sesión</button>
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    );
};

export default HeroSection;