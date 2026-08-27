import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  Megaphone,
  Target,
  TrendingUp,
  LogOut,
  User,
  Layers,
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  return <LayoutDefault children={children} />
}

export default function LayoutDefault({ children }: LayoutProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/importar', label: 'Importar', icon: Upload },
    { to: '/campanhas', label: 'Campanhas', icon: Megaphone },
    { to: '/projecoes', label: 'Projeções', icon: TrendingUp },
    { to: '/metas', label: 'Metas', icon: Target },
  ]

  const operationalNavItems = [
    { to: '/analise-semanal', label: 'Análise Semanal', icon: ClipboardList },
    { to: '/diagnosticos', label: 'Diagnósticos', icon: Stethoscope },
    { to: '/testes', label: 'Testes', icon: FlaskConical },
    { to: '/benchmarks', label: 'Benchmarks', icon: BarChart3 },
    { to: '/desenvolvimento', label: 'Desenvolvimento', icon: UserCog },
  ]

  // Page title and subtitle mapping
  const getHeaderInfo = () => {
    switch (location.pathname) {
      case '/':
        return {
          title: 'Dashboard de Performance',
          subtitle: 'Visão executiva e operacional Meta Ads & Google Ads (Modelo Angelus)',
          showPeriodSelector: true,
          showImportButton: true,
        }
      case '/importar':
        return {
          title: 'Importação de Dados',
          subtitle: 'Importe as abas META_ADS ou GOOGLE_ADS da planilha Angelus',
          showPeriodSelector: false,
          showImportButton: false,
        }
      case '/campanhas':
        return {
          title: 'Campanhas & Anúncios',
          subtitle: 'Desempenho detalhado por objetivo, conjunto e anúncio',
          showPeriodSelector: true,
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
          title: 'Projeções & Cenários',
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 border-r border-slate-800 shrink-0 z-30 select-none">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800/80 gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white">Pulso Digital</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Angelus
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Performance de Mídia</p>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Métricas & Performance
            </div>
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group relative',
                    isActive
                      ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60',
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0 transition-colors',
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200',
                    )}
                  />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Registros
            </div>
            {operationalNavItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.startsWith(item.to)

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-all group relative',
                    isActive
                      ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60',
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0 transition-colors',
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200',
                    )}
                  />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        </div>

        {/* User Profile & Logout Bottom */}
        <div className="p-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-semibold text-xs shrink-0">
                {user?.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-medium text-slate-200 truncate leading-none">
                  {user?.name || 'Gestor Angelus'}
                </p>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  {user?.email || 'angelus@odontologia.com.br'}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => logout()}
              className="h-8 w-8 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
              title="Sair do sistema"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-slate-900 border-slate-800 text-white">
          <SheetHeader className="h-16 flex flex-row items-center justify-between px-6 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold">
                <Layers className="h-4 w-4" />
              </div>
              <SheetTitle className="text-white text-sm font-bold">Pulso Digital</SheetTitle>
            </div>
          </SheetHeader>

          <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-140px)]">
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Métricas
              </div>
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to)

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all',
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800',
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-800">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Registros
              </div>
              {operationalNavItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname.startsWith(item.to)

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-all',
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800',
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800/80 bg-slate-900">
            <Button
              variant="outline"
              onClick={() => {
                setMobileDrawerOpen(false)
                logout()
              }}
              className="w-full justify-start gap-2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 text-xs"
            >
              <LogOut className="h-4 w-4" />
              Sair da conta
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP HEADER BAR */}
        <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-20 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden h-9 w-9 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight truncate">
                {headerInfo.title}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block truncate">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {headerInfo.showImportButton && (
              <Button
                onClick={() => navigate('/importar')}
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm text-xs font-medium gap-1.5 h-8 sm:h-9"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Importar Planilha</span>
                <span className="sm:hidden">Importar</span>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                    {user?.name ? user.name[0].toUpperCase() : 'A'}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 text-xs">
                <DropdownMenuLabel>
                  <p className="font-semibold text-slate-900">{user?.name || 'Gestor Angelus'}</p>
                  <p className="text-[10px] text-slate-500 font-normal truncate">
                    {user?.email || 'angelus@odontologia.com.br'}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/metas')} className="cursor-pointer">
                  <Target className="mr-2 h-3.5 w-3.5 text-slate-500" />
                  Metas por Objetivo
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/importar')} className="cursor-pointer">
                  <Upload className="mr-2 h-3.5 w-3.5 text-slate-500" />
                  Importar Planilha
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  className="cursor-pointer text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                >
                  <LogOut className="mr-2 h-3.5 w-3.5" />
                  Sair do Sistema
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* MAIN BODY SCROLLABLE */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  )
}
