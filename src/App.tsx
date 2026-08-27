import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import LayoutWrapper from './components/LayoutWrapper'
import ProtectedRoute from './components/ProtectedRoute'
import Index from './pages/Index'
import Importar from './pages/Importar'
import Campanhas from './pages/Campanhas'
import Metas from './pages/Metas'
import Projecoes from './pages/Projecoes'
import AnaliseSemanal from './pages/AnaliseSemanal'
import Diagnosticos from './pages/Diagnosticos'
import Testes from './pages/Testes'
import Benchmarks from './pages/Benchmarks'
import DesenvGabi from './pages/DesenvGabi'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import { Toaster } from '@/components/ui/sonner'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<LayoutWrapper />}>
              <Route path="/" element={<Index />} />
              <Route path="/importar" element={<Importar />} />
              <Route path="/campanhas" element={<Campanhas />} />
              <Route path="/metas" element={<Metas />} />
              <Route path="/projecoes" element={<Projecoes />} />
              <Route path="/analise-semanal" element={<AnaliseSemanal />} />
              <Route path="/diagnosticos" element={<Diagnosticos />} />
              <Route path="/testes" element={<Testes />} />
              <Route path="/benchmarks" element={<Benchmarks />} />
              <Route path="/desenvolvimento" element={<DesenvGabi />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </BrowserRouter>
  )
}
