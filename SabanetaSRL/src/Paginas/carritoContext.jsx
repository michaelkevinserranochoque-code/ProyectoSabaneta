import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '../Roles/AuthContext.jsx';

const CarritoContext = createContext();

export const useCarrito = () => useContext(CarritoContext);

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const CarritoProvider = ({ children }) => {
    const { user, authToken, authFetch } = useAuth();
    const [cart, setCart] = useState([]);

    // Cargar el carrito del usuario desde MySQL cuando inicia sesión
    const cargarCarritoUsuario = useCallback(async () => {
        if (!user || !authToken) {
            setCart([]);
            return;
        }

        try {
            const res = await authFetch(`${API_BASE_URL}/api/Carrito`);
            if (res.ok) {
                const items = await res.json();
                setCart(items);
            } else {
                setCart([]);
            }
        } catch (err) {
            console.error('Error al cargar el carrito del usuario:', err);
            setCart([]);
        }
    }, [user, authToken, authFetch]);

    // Se ejecuta automáticamente al iniciar sesión, cambiar de usuario o cerrar sesión
    useEffect(() => {
        if (user && authToken) {
            cargarCarritoUsuario();
        } else {
            setCart([]); // Limpia el carrito visual al cerrar sesión
        }
    }, [user, authToken, cargarCarritoUsuario]);

    const addToCart = async (product) => {
        if (!user || !authToken) {
            alert('Debes iniciar sesión para agregar productos a tu carrito.');
            return false;
        }

        // Actualización optimista inmediata en interfaz
        setCart(curr => {
            const isItemInCart = curr.find(item => item.id_producto === product.id_producto);
            if (isItemInCart) {
                return curr.map(item =>
                    item.id_producto === product.id_producto
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...curr, { ...product, quantity: 1 }];
        });

        // Guardar en MySQL
        try {
            const res = await authFetch(`${API_BASE_URL}/api/Carrito/agregar`, {
                method: 'POST',
                body: JSON.stringify({
                    id_producto: product.id_producto,
                    precio: product.precio
                })
            });
            if (!res.ok) {
                await cargarCarritoUsuario();
            }
            return true;
        } catch (err) {
            console.error('Error al guardar producto en carrito:', err);
            await cargarCarritoUsuario();
            return false;
        }
    };

    const removeFromCart = async (id_producto) => {
        if (!user || !authToken) return;

        setCart(curr => {
            const item = curr.find(i => i.id_producto === id_producto);
            if (!item) return curr;
            if (item.quantity === 1) return curr.filter(i => i.id_producto !== id_producto);
            return curr.map(i => i.id_producto === id_producto ? { ...i, quantity: i.quantity - 1 } : i);
        });

        try {
            await authFetch(`${API_BASE_URL}/api/Carrito/restar/${id_producto}`, {
                method: 'PUT'
            });
        } catch (err) {
            console.error('Error al restar del carrito:', err);
            await cargarCarritoUsuario();
        }
    };

    const deleteFromCart = async (id_producto) => {
        if (!user || !authToken) return;

        setCart(curr => curr.filter(i => i.id_producto !== id_producto));

        try {
            await authFetch(`${API_BASE_URL}/api/Carrito/eliminar/${id_producto}`, {
                method: 'DELETE'
            });
        } catch (err) {
            console.error('Error al eliminar del carrito:', err);
            await cargarCarritoUsuario();
        }
    };

    const clearCart = async () => {
        if (!user || !authToken) {
            setCart([]);
            return;
        }

        setCart([]);
        try {
            await authFetch(`${API_BASE_URL}/api/Carrito/vaciar`, {
                method: 'DELETE'
            });
        } catch (err) {
            console.error('Error al vaciar carrito:', err);
        }
    };

    const total = cart.reduce((acc, item) => acc + (item.precio * item.quantity), 0);

    return (
        <CarritoContext.Provider value={{ cart, addToCart, removeFromCart, deleteFromCart, clearCart, total }}>
            {children}
        </CarritoContext.Provider>
    );
};