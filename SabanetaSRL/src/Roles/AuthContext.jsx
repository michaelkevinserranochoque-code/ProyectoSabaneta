import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [authToken, setAuthToken] = useState(() => localStorage.getItem('authToken') || null);
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem('user');
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            return null;
        }
    });
    const [loading, setLoading] = useState(false);

    const isAdmin = Boolean(authToken && user && user.rol === 'administrador');

    const login = async (credentials) => {
        setLoading(true);
        try {
            
            const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
            const API_LOGIN_URL = `${API_BASE_URL}/api/Login`;
            const response = await fetch(API_LOGIN_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    correo: credentials.email,
                    contraseña: credentials.password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || 'Credenciales inválidas.');
            }

            // Verificamos que el backend haya entregado un JWT real
            if (!data.token || !data.user) {
                throw new Error('Respuesta inválida del servidor: falta el token de autenticación.');
            }

            const fetchedUser = {
                id: data.user.id_usuario,
                nombres: data.user.nombres,
                rol: data.user.rol,
                correo: data.user.correo || credentials.email,
            };

            localStorage.setItem('authToken', data.token);
            localStorage.setItem('user', JSON.stringify(fetchedUser));

            setAuthToken(data.token);
            setUser(fetchedUser);

            return true;
        } catch (error) {
            console.error('Error de login:', error.message);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        setAuthToken(null);
        setUser(null);
    };

    // Helper para enviar el JWT automáticamente en rutas protegidas (@admin_required)
    const authFetch = async (url, options = {}) => {
        const headers = {
            ...(options.headers || {}),
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        };

        // Solo agregamos Content-Type JSON si no estamos enviando FormData (imágenes)
        if (!(options.body instanceof FormData) && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(url, { ...options, headers });

        // Si el token expiró (8h) o es inválido, cerramos sesión automáticamente
        if (response.status === 401) {
            logout();
            throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
        }

        return response;
    };

    const value = {
        authToken,
        user,
        isAdmin,
        loading,
        login,
        logout,
        authFetch,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};