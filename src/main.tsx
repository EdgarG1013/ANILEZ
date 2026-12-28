import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import './styles/index.css'
import { router } from './router'
import { AuthProvider } from './store/auth'
import { BibliotecaProvider } from './store/biblioteca'
import { clienteConsultas } from './api/consultas'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <AuthProvider>
        {/* Un solo provider de biblioteca para toda la app (público y panel) */}
        <BibliotecaProvider>
          <RouterProvider router={router} />
        </BibliotecaProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
