import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../Roles/AuthContext.jsx'; 
import './Login.css';

const Login = () => {
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [error, setError] = useState(null); 
    const [loading, setLoading] = useState(false); 
    const [showPassword, setShowPassword] = useState(false); // Mostrar/ocultar clave
    
    const { login } = useAuth(); 
    const navigate = useNavigate(); 

    const handleChange = (e) => {
        setCredentials({
            ...credentials,
            [e.target.name]: e.target.value,
        });
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const success = await login(credentials);
            if (success) {
                navigate('/productos'); 
            }
        } catch (err) {
            console.error("Error al iniciar sesión:", err.message);
            setError(err.message || 'Credenciales incorrectas o error de conexión.'); 
        } finally {
            setLoading(false); 
        }
    };
    
    const handleRegisterClick = () => {
        navigate('/registro');
    };

    return (
        <div className="login-wrapper">
            <div className="login-card"> 
                {/* Cabecera visual de la marca */}
                <div className="login-header">
                    <span className="brand-badge">Sabaneta S.R.L.</span>
                    <h2>Iniciar Sesión</h2>
                    <p className="login-subtitle">Ingresa a tu cuenta</p>
                </div>
                
                {/* Mensaje de error formateado */}
                {error && <div className="error-box">⚠️ {error}</div>}
                
                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="email">Correo Electrónico</label>
                        <input 
                            type="email" 
                            id="email" 
                            name="email" 
                            placeholder=""
                            value={credentials.email}
                            onChange={handleChange}
                            required 
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Contraseña</label>
                        <div className="password-input-wrapper">
                            <input 
                                type={showPassword ? "text" : "password"} 
                                id="password" 
                                name="password" 
                                placeholder=""
                                value={credentials.password}
                                onChange={handleChange}
                                required 
                            />
                            <button 
                                type="button" 
                                className="toggle-password-btn" 
                                onClick={() => setShowPassword(!showPassword)}
                                title={showPassword ? "Ocultar" : "Mostrar"}
                            >
                                {showPassword ? "🙈" : "👁️"}
                            </button>
                        </div>
                    </div>

                    <div className="login-actions">
                        <button type="submit" className="login-button" disabled={loading}>
                            {loading ? 'Cargando...' : 'Entrar'}
                        </button>
                        <button type="button" className="register-button" onClick={handleRegisterClick}>
                            Registrarse
                        </button>
                    </div>
                </form>

                <p className="forgot-password" onClick={() => alert("Por favor contacta al administrador del sistema para restablecer tu acceso.")}>
                    ¿Olvidaste tu contraseña?
                </p>
            </div>
        </div>
    );
};

export default Login;