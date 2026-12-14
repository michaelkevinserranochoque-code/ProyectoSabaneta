// src/main.jsx

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './Roles/AuthContext.jsx'; // <-- 1. IMPORTAR EL CONTEXT

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* 2. ENVOLVER APP CON EL PROVEEDOR */}
    <AuthProvider> 
      <App />
    </AuthProvider>
  </StrictMode>,
)