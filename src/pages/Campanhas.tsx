import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Megaphone,
  Search,
  Filter,
  Layers,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  DollarSign,
  Users,
  MousePointerClick,
  Activity,
  ArrowUpDown,
  FileSpreadsheet,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts'
import { toast } from 'sonner'
import { campaignsService, metricsService } from '@/services/marketing'
import type { CampaignRecord, DailyMetricRecord, PlatformType, CampaignStatus } from '@/types'
import {
  formatCurrencyBRL,
  formatCompactNumber,
  formatNumberBR,
  formatDateBR,
  formatDateShortBR,
} from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Campanhas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([])
  const [metrics, setMetrics] = useState<DailyMetricRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [expandedCampId, setExpandedCampId] = useState<string | null>(null)

  // Filters from URL query params
  const platformFilter = (searchParams.get('platform') as 'all' | 'meta' | 'google') || 'all'
  const statusFilter =
    (searchParams.get('status') as 'all' | 'ativa' | 'pausada' | 'encerrada') || 'all'
  const searchQuery = searchParams.get('q') || ''

  const loadData = async () => {
    try {
      const [cList, mList] = await Promise.all([
        campaignsService.getAll(),
        metricsService.getAllMetrics(),
      ])
      setCampaigns(cList)
      setMetrics(mList)
    } catch (err) {
      console.error('Error fetching campaigns:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('campaigns', () => loadData())
  useRealtime('daily_metrics', () => loadData())

  // Update query params
  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value && value !== 'all') {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    setSearchParams(params, { replace: true })
  }

  // Handle status inline toggle
  const handleStatusChange = async (campId: string, newStatus: CampaignStatus) => {
    try {
      await campaignsService.updateStatus(campId, newStatus)
      setCampaigns((prev) => prev.map((c) => (c.id === campId ? { ...c, status: newStatus } : c)))
      toast.success(`Status da campanha atualizado para ${newStatus}.`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao atualizar status'
      toast.error(`Erro: ${msg}`)
    }
  }

  // Group metrics by campaign
  const campaignStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        totalCost: number
        totalReach: number
        totalImpressions: number
        totalClicks: number
        totalConversions: number
        history30d: Array<{ date: string; displayDate: string; cost: number; clicks: number }>
      }
    >()

    metrics.forEach((m) => {
      const campId = m.campaign
      if (!map.has(campId)) {
        map.set(campId, {
          totalCost: 0,
          totalReach: 0,
          totalImpressions: 0,
          totalClicks: 0,
          totalConversions: 0,
          history30d: [],
        })
      }

      const entry = map.get(campId)!
      entry.totalCost += m.cost || 0
      entry.totalReach += m.reach || 0
      entry.totalImpressions += m.impressions || 0
      entry.totalClicks += m.clicks || 0
      entry.totalConversions += m.conversions || 0

      entry.history30d.push({
        date: m.date.slice(0, 10),
        displayDate: formatDateShortBR(m.date.slice(0, 10)),
        cost: m.cost || 0,
        clicks: m.clicks || 0,
      })
    })

    // Sort historical series
    map.forEach((val) => {
      val.history30d.sort((a, b) => a.date.localeCompare(b.date))
      val.history30d = val.history30d.slice(-30)
    })

    return map
  }, [metrics])

  // Filtered campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((camp) => {
      if (platformFilter !== 'all' && camp.platform !== platformFilter) return false
      if (statusFilter !== 'all' && camp.status !== statusFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesName = camp.name.toLowerCase().includes(q)
        const matchesObjective = camp.objective?.toLowerCase().includes(q)
        if (!matchesName && !matchesObjective) return false
      }
      return true
    })
  }, [campaigns, platformFilter, statusFilter, searchQuery])

  // Summary strip metrics
  const summaryStrip = useMemo(() => {
    let activeCount = 0
    let totalSpend = 0
    let totalReach = 0

    filteredCampaigns.forEach((c) => {
      if (c.status === 'ativa') activeCount++
      const stats = campaignStatsMap.get(c.id)
      if (stats) {
        totalSpend += stats.totalCost
        totalReach += stats.totalReach
      }
    })

    return {
      activeCount,
      totalSpend,
      totalReach,
    }
  }, [filteredCampaigns, campaignStatsMap])

  return (
    <div className="space-y-6 pb-12">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Campanhas Ativas
              </p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-slate-900 font-mono">
                  {summaryStrip.activeCount}
                </p>
                <span className="text-xs text-slate-400">
                  de {filteredCampaigns.length} listadas
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Investimento Consolidado
              </p>
              <p className="text-2xl font-bold text-emerald-700 font-mono">
                {formatCurrencyBRL(summaryStrip.totalSpend)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Alcance Total Acumulado
              </p>
              <p className="text-2xl font-bold text-blue-700 font-mono">
                {formatCompactNumber(summaryStrip.totalReach)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* Left: Platform Segmented buttons */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100/80 border border-slate-200">
          <button
            type="button"
            onClick={() => updateFilters('platform', 'all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas
          </button>
          <button
            type="button"
            onClick={() => updateFilters('platform', 'meta')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'meta'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Meta Ads
          </button>
          <button
            type="button"
            onClick={() => updateFilters('platform', 'google')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'google'
                ? 'bg-amber-500 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-200" />
            Google Ads
          </button>
        </div>

        {/* Right: Status Filter & Search Input */}
        <div className="flex flex-1 sm:flex-initial items-center gap-3">
          <div className="w-36">
            <Select value={statusFilter} onValueChange={(val) => updateFilters('status', val)}>
              <SelectTrigger className="h-9 bg-white text-xs border-slate-200">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  Todos Status
                </SelectItem>
                <SelectItem value="ativa" className="text-xs">
                  Ativa
                </SelectItem>
                <SelectItem value="pausada" className="text-xs">
                  Pausada
                </SelectItem>
                <SelectItem value="encerrada" className="text-xs">
                  Encerrada
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Buscar campanha…"
              value={searchQuery}
              onChange={(e) => updateFilters('q', e.target.value)}
              className="h-9 pl-9 text-xs border-slate-200 bg-white placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/90 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Campanha</th>
                <th className="py-3.5 px-3">Plataforma</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3 text-right">Gasto (R$)</th>
                <th className="py-3.5 px-3 text-right">Alcance</th>
                <th className="py-3.5 px-3 text-right">Cliques</th>
                <th className="py-3.5 px-3 text-right">CTR</th>
                <th className="py-3.5 px-3 text-right">Conversões</th>
                <th className="py-3.5 px-3 text-center">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Filter className="h-8 w-8 text-slate-300" />
                      <p className="font-semibold text-slate-700">
                        Nenhuma campanha corresponde aos filtros.
                      </p>
                      <p className="text-xs text-slate-400">
                        Tente ajustar a busca ou limpar os filtros de status/plataforma.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => {
                  const stats = campaignStatsMap.get(camp.id) || {
                    totalCost: 0,
                    totalReach: 0,
                    totalImpressions: 0,
                    totalClicks: 0,
                    totalConversions: 0,
                    history30d: [],
                  }

                  const ctr =
                    stats.totalImpressions > 0
                      ? ((stats.totalClicks / stats.totalImpressions) * 100).toFixed(2)
                      : '0.00'

                  const isExpanded = expandedCampId === camp.id

                  return (
                    <tbody key={camp.id} className="group">
                      <tr
                        onClick={() => setExpandedCampId(isExpanded ? null : camp.id)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        {/* Name */}
                        <td className="py-3.5 px-4 font-medium text-slate-900 max-w-xs">
                          <div className="flex items-center gap-2">
                            <div
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                camp.platform === 'meta'
                                  ? 'bg-blue-50 text-blue-600'
                                  : 'bg-amber-50 text-amber-600'
                              }`}
                            >
                              <Megaphone className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{camp.name}</p>
                              {camp.objective && (
                                <p className="truncate text-[10px] text-slate-400">
                                  {camp.objective}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Platform Badge */}
                        <td className="py-3.5 px-3">
                          <Badge
                            className={`text-[10px] ${
                              camp.platform === 'meta'
                                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                          >
                            {camp.platform === 'meta' ? 'Meta' : 'Google'}
                          </Badge>
                        </td>

                        {/* Status Inline Dropdown */}
                        <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                                  camp.status === 'ativa'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : camp.status === 'pausada'
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    camp.status === 'ativa'
                                      ? 'bg-emerald-500'
                                      : camp.status === 'pausada'
                                        ? 'bg-amber-500'
                                        : 'bg-slate-400'
                                  }`}
                                />
                                {camp.status.charAt(0).toUpperCase() + camp.status.slice(1)}
                                <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="text-xs">
                              <DropdownMenuItem
                                onClick={() => handleStatusChange(camp.id, 'ativa')}
                                className="text-emerald-700 font-medium cursor-pointer"
                              >
                                Ativa
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleStatusChange(camp.id, 'pausada')}
                                className="text-amber-700 font-medium cursor-pointer"
                              >
                                Pausada
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleStatusChange(camp.id, 'encerrada')}
                                className="text-slate-700 font-medium cursor-pointer"
                              >
                                Encerrada
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>

                        {/* Spend */}
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                          {formatCurrencyBRL(stats.totalCost)}
                        </td>

                        {/* Reach */}
                        <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                          {camp.platform === 'meta' ? formatCompactNumber(stats.totalReach) : '—'}
                        </td>

                        {/* Clicks */}
                        <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                          {formatNumberBR(stats.totalClicks)}
                        </td>

                        {/* CTR */}
                        <td className="py-3.5 px-3 text-right font-mono text-slate-700">{ctr}%</td>

                        {/* Conversions */}
                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-emerald-700">
                          {stats.totalConversions}
                        </td>

                        {/* Chevron */}
                        <td className="py-3.5 px-3 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-400 group-hover:text-slate-700"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                        </td>
                      </tr>

                      {/* Expanded Sparkline & Quick Stats Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={9} className="p-6">
                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                                    Desempenho dos Últimos 30 Dias
                                  </h4>
                                  <p className="text-[11px] text-slate-500">
                                    Histórico diário de custo e cliques
                                  </p>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-mono">
                                  <span>
                                    CPC Médio:{' '}
                                    <strong className="text-slate-900">
                                      {stats.totalClicks > 0
                                        ? formatCurrencyBRL(stats.totalCost / stats.totalClicks)
                                        : '—'}
                                    </strong>
                                  </span>
                                  <span>
                                    CPA Médio:{' '}
                                    <strong className="text-emerald-700">
                                      {stats.totalConversions > 0
                                        ? formatCurrencyBRL(
                                            stats.totalCost / stats.totalConversions,
                                          )
                                        : '—'}
                                    </strong>
                                  </span>
                                </div>
                              </div>

                              <div className="h-40 w-full">
                                {stats.history30d.length > 0 ? (
                                  <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={stats.history30d}>
                                      <defs>
                                        <linearGradient
                                          id={`campSpark-${camp.id}`}
                                          x1="0"
                                          y1="0"
                                          x2="0"
                                          y2="1"
                                        >
                                          <stop
                                            offset="0%"
                                            stopColor={
                                              camp.platform === 'meta' ? '#2563EB' : '#F59E0B'
                                            }
                                            stopOpacity={0.4}
                                          />
                                          <stop
                                            offset="100%"
                                            stopColor={
                                              camp.platform === 'meta' ? '#2563EB' : '#F59E0B'
                                            }
                                            stopOpacity={0.0}
                                          />
                                        </linearGradient>
                                      </defs>
                                      <Tooltip
                                        formatter={(val: any) => [
                                          formatCurrencyBRL(Number(val) || 0),
                                          'Custo',
                                        ]}
                                        labelFormatter={(l) => `Data: ${l}`}
                                        contentStyle={{
                                          backgroundColor: '#0F172A',
                                          borderRadius: '0.5rem',
                                          color: '#fff',
                                          fontSize: '11px',
                                        }}
                                      />
                                      <Area
                                        type="monotone"
                                        dataKey="cost"
                                        stroke={camp.platform === 'meta' ? '#2563EB' : '#F59E0B'}
                                        strokeWidth={2}
                                        fill={`url(#campSpark-${camp.id})`}
                                      />
                                    </AreaChart>
                                  </ResponsiveContainer>
                                ) : (
                                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                    Nenhuma métrica diária gravada para esta campanha.
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card Stack */}
      <div className="block md:hidden space-y-3">
        {filteredCampaigns.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Nenhuma campanha encontrada com os filtros selecionados.
          </div>
        ) : (
          filteredCampaigns.map((camp) => {
            const stats = campaignStatsMap.get(camp.id) || {
              totalCost: 0,
              totalReach: 0,
              totalImpressions: 0,
              totalClicks: 0,
              totalConversions: 0,
              history30d: [],
            }
            const isExpanded = expandedCampId === camp.id

            return (
              <Card key={camp.id} className="border-slate-200 shadow-sm bg-white overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          className={`text-[10px] ${
                            camp.platform === 'meta'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {camp.platform === 'meta' ? 'Meta' : 'Google'}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            camp.status === 'ativa'
                              ? 'text-emerald-700 border-emerald-300'
                              : camp.status === 'pausada'
                                ? 'text-amber-700 border-amber-300'
                                : 'text-slate-500 border-slate-300'
                          }`}
                        >
                          {camp.status}
                        </Badge>
                      </div>
                      <h4 className="font-semibold text-slate-900 text-sm">{camp.name}</h4>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setExpandedCampId(isExpanded ? null : camp.id)}
                      className="h-8 w-8 text-slate-400"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 font-sans text-[10px] block">
                        Gasto Total
                      </span>
                      <strong className="text-slate-900">
                        {formatCurrencyBRL(stats.totalCost)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-sans text-[10px] block">Conversões</span>
                      <strong className="text-emerald-700">{stats.totalConversions}</strong>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-700">
                        Histórico de Custo (30d):
                      </p>
                      <div className="h-28 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={stats.history30d}>
                            <Area
                              type="monotone"
                              dataKey="cost"
                              stroke={camp.platform === 'meta' ? '#2563EB' : '#F59E0B'}
                              fill={camp.platform === 'meta' ? '#93C5FD' : '#FDE68A'}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
