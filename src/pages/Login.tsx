import { useState, type FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import {
  Activity,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function Login() {
  const [email, setEmail] = useState('admin@pulsodigital.com.br')
  const [password, setPassword] = useState('admin123')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/'

  if (isAuthenticated) {
    navigate(from, { replace: true })
    return null
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      console.error('Login error:', err)
      setError('Credenciais inválidas. Verifique seu e-mail e senha.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-[#0B1220]">
      {/* Left panel - Brand & abstract visual (desktop 55%) */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col justify-between p-12 bg-gradient-to-br from-[#0B1220] via-[#0F172A] to-[#1E1B4B] border-r border-slate-800/60 overflow-hidden">
        {/* Glow Orbs */}
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-80 h-80 rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-500/30">
            <Activity className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white font-sans">
              Pulso <span className="text-indigo-400">Digital</span>
            </span>
            <p className="text-xs text-slate-400">Marketing Intelligence Hub</p>
          </div>
        </div>

        {/* Abstract animated line chart illustration */}
        <div className="relative z-10 my-auto py-8">
          <div className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500/50" />
                <span className="text-xs font-medium text-slate-300">Meta Ads</span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 ml-3 shadow-sm shadow-amber-400/50" />
                <span className="text-xs font-medium text-slate-300">Google Ads</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                +24.8% ROAS
              </span>
            </div>

            {/* SVG animated waveform */}
            <div className="h-44 w-full pt-4">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 400 120" fill="none">
                <defs>
                  <linearGradient id="gradMeta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="gradGoogle" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Area Meta */}
                <path
                  d="M0,90 Q50,40 100,65 T200,30 T300,55 T400,20 L400,120 L0,120 Z"
                  fill="url(#gradMeta)"
                />
                {/* Stroke Meta */}
                <path
                  d="M0,90 Q50,40 100,65 T200,30 T300,55 T400,20"
                  stroke="#3B82F6"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="animate-pulse"
                />

                {/* Area Google */}
                <path
                  d="M0,105 Q60,85 120,70 T240,45 T320,35 T400,50 L400,120 L0,120 Z"
                  fill="url(#gradGoogle)"
                />
                {/* Stroke Google */}
                <path
                  d="M0,105 Q60,85 120,70 T240,45 T320,35 T400,50"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />

                {/* Pulse points */}
                <circle cx="200" cy="30" r="4" fill="#60A5FA" className="animate-ping" />
                <circle cx="200" cy="30" r="4" fill="#3B82F6" />
                <circle cx="320" cy="35" r="4" fill="#FBBF24" />
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-center">
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-medium">
                  Gasto Sincronizado
                </p>
                <p className="text-sm font-semibold text-white">R$ 38.450,00</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-medium">Alcance Único</p>
                <p className="text-sm font-semibold text-white">482 mil</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-medium">CPC Médio</p>
                <p className="text-sm font-semibold text-emerald-400">R$ 1,82</p>
              </div>
            </div>
          </div>
        </div>

        {/* Hero headline & value proposition */}
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300 border border-indigo-500/20">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Sincronização 100% via planilhas oficiais .xlsx</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Seu marketing sob controle. Dados de Meta e Google em um só lugar.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
            Importe suas exportações diárias do Meta Ads Manager e Google Ads. Analise custos,
            alcance, ROAS e gere projeções inteligentes sem digitação manual de métricas.
          </p>
        </div>
      </div>

      {/* Right panel - Login form (45% desktop / 100% mobile) */}
      <div className="flex w-full lg:w-[45%] items-center justify-center p-6 sm:p-12 bg-[#0B1220]">
        <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-8 backdrop-blur-xl shadow-2xl">
          {/* Mobile brand header */}
          <div className="flex lg:hidden items-center gap-3 justify-center mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              Pulso <span className="text-indigo-400">Digital</span>
            </span>
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-white">Acesse sua conta</h1>
            <p className="text-sm text-slate-400">
              Digite seu e-mail e senha para acessar o painel de métricas.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-medium text-slate-300">
                E-mail corporativo
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="seu.email@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 border-slate-700 bg-slate-900/80 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:ring-indigo-500/20"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-medium text-slate-300">
                  Senha de acesso
                </Label>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 pr-11 border-slate-700 bg-slate-900/80 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 font-medium text-white shadow-lg shadow-indigo-600/30 hover:from-indigo-600 hover:to-violet-700 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Entrando no painel…
                </>
              ) : (
                <>
                  Entrar no Pulso Digital
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          {/* Quick Demo Credentials Help */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs text-slate-400 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-slate-300">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Acesso Demo pré-configurado:</span>
            </div>
            <p className="font-mono text-slate-400 text-[11px]">
              admin@pulsodigital.com.br / admin123
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
