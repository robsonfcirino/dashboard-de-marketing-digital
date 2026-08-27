import { useState, type ReactNode } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  LayoutDashboard,
  Upload,
  Megaphone,
  Target,
  TrendingUp,
  LogOut,
  Menu,
  X,
  Calendar,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  ClipboardList,
  Stethoscope,
  FlaskConical,
  BarChart3,
  UserCog,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'

interface LayoutProps {
  periodDays?: 7 | 30 | 90
  onPeriodChange?: (days: 7 | 30 | 90) => void
}

export default function Layout({ periodDays = 30, onPeriodChange }: LayoutProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  const navItems = [
    { to: '/', label: 'Dashboard Geral', icon: LayoutDashboard },
    { to: '/campanhas', label: 'Campanhas & Anúncios', icon: Megaphone },
    { to: '/metas', label: 'Metas por Objetivo', icon: Target },
    { to: '/projecoes', label: 'Projeções & Cenários', icon: TrendingUp },
    { to: '/importar', label: 'Importar Planilha', icon: Upload },
  ]

  const operationalNavItems = [
    { to: '/analise-semanal', label: 'Análise Semanal', icon: ClipboardList },
    { to: '/diagnosticos', label: 'Diagnósticos', icon: Stethoscope },
    { to: '/testes', label: 'Testes & Exp.', icon: FlaskConical },
    { to: '/benchmarks', label: 'Benchmarks', icon: BarChart3 },
    { to: '/desenvolvimento', label: 'Desenvolvimento Gabi', icon: UserCog },
  ]

  // Page title and subtitle mapping
  const getHeaderInfo = () => {
    switch (location.pathname) {
      case '/':
        return {
          title: 'Visão Geral',
          subtitle: 'Acompanhe o desempenho das suas campanhas Meta e Google',
          showPeriodSelector: true,
          showImportButton: false,
        }
      case '/importar':
        return {
          title: 'Importar Dados',
          subtitle:
            'Os dados são cadastrados a partir das planilhas Excel exportadas pela Meta e pelo Google — sem preenchimento manual.',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/campanhas':
        return {
          title: 'Campanhas',
          subtitle: 'Todas as suas campanhas Meta e Google com segmentações regionais',
          showPeriodSelector: false,
          showImportButton: true,
        }
      case '/metas':
        return {
          title: 'Metas & Objetivos',
          subtitle: 'Metas de performance por objetivo e tipo de campanha (Angelus)',
          showPeriodSelector: false,
          showImportButton: true,
        }
      case '/projecoes':
        return {
          title: 'Projeções',
          subtitle: 'Estimativas de custo e alcance com base no desempenho histórico',
          showPeriodSelector: true,
          showImportButton: true,
        }
      case '/analise-semanal':
        return {
          title: 'Análise Semanal (Operacional)',
          subtitle: 'Registro contínuo de diagnósticos, hipóteses, ações e revisões',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/diagnosticos':
        return {
          title: 'Guia de Diagnósticos',
          subtitle: 'Investigação sistemática de sintomas e aprendizados práticos',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/testes':
        return {
          title: 'Testes & Experimentação',
          subtitle: 'Registro e tracking de testes A/B de criativos, públicos e páginas',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/benchmarks':
        return {
          title: 'Histórico de Benchmarks',
          subtitle: 'Consolidado histórico de investimento e métricas por canal',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/desenvolvimento':
        return {
          title: 'Desenvolvimento Técnico (Gabi)',
          subtitle: 'Reflexões e evolução individual de performance de mídia',
          showPeriodSelector: false,
          showImportButton: false,
        }
      default:
        return {
          title: 'Visão Geral',
          subtitle: 'Acompanhamento integrado de Meta Ads e Google Ads',
          showPeriodSelector: true,
          showImportButton: true,
        }
    }
  }

  const headerInfo = getHeaderInfo()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PD'

  return (
    <div className="flex min-h-screen w-full bg-[#F4F5F9] text-slate-800">
      {/* Mobile Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar (Fixed 260px, #0B1220) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between bg-[#0B1220] p-4 text-white transition-transform duration-300 md:translate-x-0 ${
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top brand */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-600/30">
                <Activity className="h-5 w-5 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-white">
                  Pulso <span className="text-indigo-400">Digital</span>
                </span>
                <p className="text-[10px] text-slate-400">Meta & Google Ads Hub</p>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 px-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute right-2 h-1.5 w-1.5 rounded-full bg-white shadow-sm" />
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* Bottom User Card with Dropdown */}
        <div className="border-t border-slate-800/80 pt-4 px-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-xl p-2 text-left hover:bg-white/[0.06] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-xs font-bold text-white shadow-sm">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {user?.name || 'Gestor de Tráfego'}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">{user?.email}</p>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 text-xs bg-[#0F172A] border-slate-800 text-white"
            >
              <div className="px-3 py-2 text-[11px] text-slate-400">
                Logado como <strong className="text-white block truncate">{user?.email}</strong>
              </div>
              <DropdownMenuSeparator className="bg-slate-800" />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer text-xs"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sair da conta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content Wrapper (offset by sidebar 260px on desktop) */}
      <div className="flex flex-1 flex-col md:pl-[260px] min-h-screen">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                {headerInfo.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-slate-500">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {/* Date Range Selector for Dashboard & Projeções */}
            {headerInfo.showPeriodSelector && (
              <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => onPeriodChange?.(7)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    periodDays === 7
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  7 dias
                </button>
                <button
                  type="button"
                  onClick={() => onPeriodChange?.(30)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    periodDays === 30
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  30 dias
                </button>
                <button
                  type="button"
                  onClick={() => onPeriodChange?.(90)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    periodDays === 90
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  90 dias
                </button>
              </div>
            )}

            {/* Import Button */}
            {headerInfo.showImportButton && (
              <Button
                onClick={() => navigate('/importar')}
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Importar dados
              </Button>
            )}
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 p-6 md:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet context={{ periodDays }} />

          {/* Subtle Bottom Caption */}
          <footer className="mt-12 text-center text-xs text-slate-400 py-4 border-t border-slate-200/60">
            Dados de Meta Ads e Google Ads sincronizados por planilhas Excel
          </footer>
        </main>
      </div>
    </div>
  )
}
