import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import LayoutContainer from '@/components/LayoutContainer'

import Login from '@/pages/Login'
import Index from '@/pages/Index'
import Importar from '@/pages/Importar'
import Campanhas from '@/pages/Campanhas'
import Metas from '@/pages/Metas'
import Projecoes from '@/pages/Projecoes'
import NotFound from '@/pages/NotFound'

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner richColors position="top-right" />
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Application Routes */}
          <Route
            element={
              <ProtectedRoute>
                <LayoutContainer />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Index />} />
            <Route path="/importar" element={<Importar />} />
            <Route path="/campanhas" element={<Campanhas />} />
            <Route path="/metas" element={<Metas />} />
            <Route path="/projecoes" element={<Projecoes />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
