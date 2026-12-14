// src/Paginas/Registro.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// Asegúrate de tener './Login.css' si lo estás usando para estilos compartidos
import './Login.css'; 

const Registro = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        nombres: '',
        apellidos: '',
        correo: '',
        contraseña: '',
        telefono: '',
    });
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
        setError(null);
        setSuccessMessage(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccessMessage(null);

        // La URL que obtuvimos de Insomnia
        const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const API_REGISTRO_URL = `${API_BASE_URL}/api/Registro`; 

        // 1. Preparar los datos que se enviarán a tu backend
        const userData = {
            // ¡AJUSTADOS PARA COINCIDIR CON TU TABLA DE BASE DE DATOS!
            "nombres": formData.nombres,
            "apellidos": formData.apellidos,
            "correo": formData.correo,
            "contraseña": formData.contraseña,
            "telefono": formData.telefono,
            "rol": 'cliente' // Asegúrate de que tu backend acepte 'rol' en español
        };
        //console.log("Datos a enviar:", userData);
        try {
            const response = await fetch(API_REGISTRO_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData), 
            });

            if (!response.ok) {
                // Intenta leer el mensaje de error del backend
                const errorData = await response.json(); 
                throw new Error(errorData.message || 'Fallo en la creación del usuario.');
            }

            // Registro exitoso
            setSuccessMessage('¡Cuenta creada exitosamente! Redireccionando al login...');
            
            // 2. Si es exitoso, redirigir al Login después de 2 segundos
            setTimeout(() => {
                navigate('/Login'); 
            }, 2000);

        } catch (err) {
            // Manejo de errores
            setError(`Error: ${err.message || 'No se pudo contactar al servidor.'}`);
            console.error('Error de registro:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-wrapper">
            <div className="login-card registration-card"> 
                <h2>Crear Cuenta</h2>
                
                {error && <p className="error-message error">{error}</p>}
                {successMessage && <p className="success-message success">{successMessage}</p>}

                <form className="login-form" onSubmit={handleSubmit}>
                    
                    {/* NOMBRES Y APELLIDOS */}
                    <div className="form-group-row">
                        <div className="form-group half-width">
                            <label htmlFor="nombres">Nombres</label>
                            <input type="text" id="nombres" name="nombres" value={formData.nombres} onChange={handleChange} required />
                        </div>
                        <div className="form-group half-width">
                            <label htmlFor="apellidos">Apellidos</label>
                            <input type="text" id="apellidos" name="apellidos" value={formData.apellidos} onChange={handleChange} required />
                        </div>
                    </div>

                    {/* CORREO */}
                    <div className="form-group">
                        <label htmlFor="correo">Correo Electrónico</label>
                        <input type="email" id="correo" name="correo" value={formData.correo} onChange={handleChange} required />
                    </div>
                    
                    {/* CONTRASEÑA */}
                    <div className="form-group">
                        <label htmlFor="contraseña">Contraseña</label>
                        <input type="password" id="contraseña" name="contraseña" value={formData.contraseña} onChange={handleChange} required />
                    </div>
                    
                    {/* TELÉFONO */}
                    <div className="form-group">
                        <label htmlFor="telefono">Teléfono</label>
                        <input type="tel" id="telefono" name="telefono" value={formData.telefono} onChange={handleChange} required />
                    </div>
                    
                    <button type="submit" className="login-button" disabled={loading}>
                        {loading ? 'Registrando...' : 'Crear Cuenta'}
                    </button>
                    
                    <button type="button" className="register-button back-to-login" onClick={() => navigate('/Login')} disabled={loading}>
                         Volver al Login
                    </button>
                </form>
            </div>
        </div>
    );
}

export default Registro;