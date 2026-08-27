import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  Layers,
  ArrowRight,
  Sparkles,
  FileSpreadsheet,
  TrendingUp,
  AlertCircle,
  Calendar,
  CheckCircle2,
  PieChart as PieChartIcon,
  BarChart3,
  Target,
  MessageSquare,
  Globe,
  ArrowUpRight,
  ArrowDownRight,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useRealtime } from '@/hooks/use-realtime'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { AiInsightsCard } from '@/components/dashboard/AiInsightsCard'
import {
  metricsService,
  campaignsService,
  importsService,
  metasService,
} from '@/services/marketing'
import type { DailyMetricRecord, CampaignRecord, ImportRecord, MetaRecord } from '@/types'
import {
  formatCurrencyBRL,
  formatCompactNumber,
  formatNumberBR,
  formatDateShortBR,
  formatDateBR,
} from '@/lib/excel/formatters'

const META_COLOR = '#2563EB'
const GOOGLE_COLOR = '#F59E0B'

interface DashboardProps {
  periodDays?: 7 | 30 | 90
}

export default function Dashboard({ periodDays = 30 }: DashboardProps) {
  const navigate = useNavigate()

  const [metrics, setMetrics] = useState<DailyMetricRecord[]>([])
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([])
  const [recentImports, setRecentImports] = useState<ImportRecord[]>([])
  const [metas, setMetas] = useState<MetaRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Fetch data
  const fetchData = async () => {
    try {
      const [allMetrics, allCampaigns, imports, allMetas] = await Promise.all([
        metricsService.getAllMetrics(),
        campaignsService.getAll(),
        importsService.getRecent(5),
        metasService.getAll(),
      ])
      setMetrics(allMetrics)
      setCampaigns(allCampaigns)
      setRecentImports(imports)
      setMetas(allMetas)
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Realtime updates
  useRealtime('daily_metrics', () => fetchData())
  useRealtime('campaigns', () => fetchData())
  useRealtime('imports', () => fetchData())
  useRealtime('metas', () => fetchData())

  // Date filtering logic
  const {
    currentPeriodMetrics,
    previousPeriodMetrics,
    dailyChartData,
    platformSplit,
    topCampaigns,
    consolidatedMedia,
  } = useMemo(() => {
    const now = new Date()
    let maxDate = now
    if (metrics.length > 0) {
      const sortedDates = metrics.map((m) => new Date(m.date).getTime()).sort((a, b) => b - a)
      if (sortedDates[0]) maxDate = new Date(sortedDates[0])
    }

    const cutoffCurrent = new Date(maxDate.getTime() - periodDays * 24 * 60 * 60 * 1000)
    const cutoffPrev = new Date(maxDate.getTime() - periodDays * 2 * 24 * 60 * 60 * 1000)

    const current = metrics.filter((m) => {
      const d = new Date(m.date)
      return d >= cutoffCurrent && d <= maxDate
    })

    const prev = metrics.filter((m) => {
      const d = new Date(m.date)
      return d >= cutoffPrev && d < cutoffCurrent
    })

    // Group by Day for Time Series
    const dayMap = new Map<
      string,
      {
        date: string
        displayDate: string
        metaCost: number
        googleCost: number
        totalCost: number
        metaReach: number
        googleReach: number
        totalReach: number
        clicks: number
        conversas: number
        lpv: number
      }
    >()

    // Pre-fill daily slots
    for (let i = periodDays - 1; i >= 0; i--) {
      const d = new Date(maxDate.getTime() - i * 24 * 60 * 60 * 1000)
      const yyyy = d.getUTCFullYear()
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
      const dd = String(d.getUTCDate()).padStart(2, '0')
      const dateKey = `${yyyy}-${mm}-${dd}`
      dayMap.set(dateKey, {
        date: dateKey,
        displayDate: formatDateShortBR(dateKey),
        metaCost: 0,
        googleCost: 0,
        totalCost: 0,
        metaReach: 0,
        googleReach: 0,
        totalReach: 0,
        clicks: 0,
        conversas: 0,
        lpv: 0,
      })
    }

    current.forEach((m) => {
      const dateKey = m.date.slice(0, 10)
      let slot = dayMap.get(dateKey)
      if (!slot) {
        slot = {
          date: dateKey,
          displayDate: formatDateShortBR(dateKey),
          metaCost: 0,
          googleCost: 0,
          totalCost: 0,
          metaReach: 0,
          googleReach: 0,
          totalReach: 0,
          clicks: 0,
          conversas: 0,
          lpv: 0,
        }
        dayMap.set(dateKey, slot)
      }

      if (m.platform === 'meta') {
        slot.metaCost += m.cost || 0
        slot.metaReach += m.reach || 0
      } else {
        slot.googleCost += m.cost || 0
      }
      slot.totalCost += m.cost || 0
      slot.totalReach += m.reach || 0
      slot.clicks += m.clicks || 0
      slot.conversas += m.conversas_iniciadas || 0
      slot.lpv += m.visualizacoes_lp || 0
    })

    const dailyChartData = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))

    // Platform Split Donut
    let metaSpend = 0
    let googleSpend = 0
    current.forEach((m) => {
      if (m.platform === 'meta') metaSpend += m.cost || 0
      else googleSpend += m.cost || 0
    })

    const totalSpend = metaSpend + googleSpend
    const platformSplit = [
      {
        name: 'Meta Ads',
        value: Math.round(metaSpend * 100) / 100,
        percent: totalSpend > 0 ? (metaSpend / totalSpend) * 100 : 0,
        color: META_COLOR,
      },
      {
        name: 'Google Ads',
        value: Math.round(googleSpend * 100) / 100,
        percent: totalSpend > 0 ? (googleSpend / totalSpend) * 100 : 0,
        color: GOOGLE_COLOR,
      },
    ]

    // Top 5 Campaigns by Spend
    const campSpendMap = new Map<
      string,
      { id: string; name: string; platform: string; spend: number; estado?: string }
    >()
    current.forEach((m) => {
      const campName = m.expand?.campaign?.name || 'Campanha Desconhecida'
      const campPlat = m.platform
      const estado = m.expand?.campaign?.estado
      const key = m.campaign || campName

      if (campSpendMap.has(key)) {
        campSpendMap.get(key)!.spend += m.cost || 0
      } else {
        campSpendMap.set(key, {
          id: key,
          name: campName,
          platform: campPlat,
          spend: m.cost || 0,
          estado,
        })
      }
    })

    const topCampaigns = Array.from(campSpendMap.values())
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 5)

    // Consolidated Media Dashboard (DASHBOARD_MIDIA reference from Angelus)
    const metaMetrics = current.filter((m) => m.platform === 'meta')
    const googleMetrics = current.filter((m) => m.platform === 'google')

    const sumField = (list: DailyMetricRecord[], field: keyof DailyMetricRecord) =>
      list.reduce((acc, m) => acc + (Number(m[field]) || 0), 0)

    const consolidatedMedia = {
      meta: {
        cost: sumField(metaMetrics, 'cost'),
        impressions: sumField(metaMetrics, 'impressions'),
        reach: sumField(metaMetrics, 'reach'),
        clicks: sumField(metaMetrics, 'clicks'),
        conversions: sumField(metaMetrics, 'conversions'),
        conversas: sumField(metaMetrics, 'conversas_iniciadas'),
        lpv: sumField(metaMetrics, 'visualizacoes_lp'),
      },
      google: {
        cost: sumField(googleMetrics, 'cost'),
        impressions: sumField(googleMetrics, 'impressions'),
        reach: 0,
        clicks: sumField(googleMetrics, 'clicks'),
        conversions: sumField(googleMetrics, 'conversions'),
        conversas: sumField(googleMetrics, 'conversas_iniciadas'),
        lpv: sumField(googleMetrics, 'visualizacoes_lp'),
      },
    }

    return {
      currentPeriodMetrics: current,
      previousPeriodMetrics: prev,
      dailyChartData,
      platformSplit,
      topCampaigns,
      consolidatedMedia,
    }
  }, [metrics, periodDays])

  // Aggregate KPI metrics
  const totalCostCurrent = currentPeriodMetrics.reduce((acc, m) => acc + (m.cost || 0), 0)
  const totalCostPrev = previousPeriodMetrics.reduce((acc, m) => acc + (m.cost || 0), 0)

  const totalReachCurrent = currentPeriodMetrics.reduce((acc, m) => acc + (m.reach || 0), 0)
  const totalReachPrev = previousPeriodMetrics.reduce((acc, m) => acc + (m.reach || 0), 0)

  const totalClicksCurrent = currentPeriodMetrics.reduce((acc, m) => acc + (m.clicks || 0), 0)
  const totalClicksPrev = previousPeriodMetrics.reduce((acc, m) => acc + (m.clicks || 0), 0)

  const cpcCurrent = totalClicksCurrent > 0 ? totalCostCurrent / totalClicksCurrent : 0
  const cpcPrev = totalClicksPrev > 0 ? totalCostPrev / totalClicksPrev : 0

  const totalConversasCurrent = currentPeriodMetrics.reduce(
    (acc, m) => acc + (m.conversas_iniciadas || 0),
    0,
  )
  const totalConversasPrev = previousPeriodMetrics.reduce(
    (acc, m) => acc + (m.conversas_iniciadas || 0),
    0,
  )

  const totalLpvCurrent = currentPeriodMetrics.reduce(
    (acc, m) => acc + (m.visualizacoes_lp || 0),
    0,
  )
  const totalLpvPrev = previousPeriodMetrics.reduce((acc, m) => acc + (m.visualizacoes_lp || 0), 0)

  // Sparklines
  const costSparkline = dailyChartData.map((d) => ({ val: d.totalCost }))
  const reachSparkline = dailyChartData.map((d) => ({ val: d.totalReach }))
  const clicksSparkline = dailyChartData.map((d) => ({ val: d.clicks }))
  const cpcSparkline = dailyChartData.map((d) => ({
    val: d.clicks > 0 ? d.totalCost / d.clicks : 0,
  }))
  const conversasSparkline = dailyChartData.map((d) => ({ val: d.conversas }))
  const lpvSparkline = dailyChartData.map((d) => ({ val: d.lpv }))

  // Calculate Metas vs Realizado summary cards
  const metasVsRealizado = useMemo(() => {
    if (metas.length === 0 || currentPeriodMetrics.length === 0) return []

    return metas.map((meta) => {
      // Find matching metrics by platform and campaign objective / tipo
      const matchingMetrics = currentPeriodMetrics.filter((m) => {
        if (m.platform !== meta.plataforma) return false
        const camp = m.expand?.campaign
        if (!camp) return true // fallback include if all
        if (meta.plataforma === 'meta') {
          return (
            camp.objective?.toLowerCase().includes(meta.objetivo_tipo.toLowerCase()) ||
            meta.objetivo_tipo.toLowerCase().includes(camp.objective?.toLowerCase() || '')
          )
        } else {
          return (
            camp.tipo_campanha?.toLowerCase().includes(meta.objetivo_tipo.toLowerCase()) ||
            meta.objetivo_tipo.toLowerCase().includes(camp.tipo_campanha?.toLowerCase() || '')
          )
        }
      })

      const targetList =
        matchingMetrics.length > 0
          ? matchingMetrics
          : currentPeriodMetrics.filter((m) => m.platform === meta.plataforma)

      const cost = targetList.reduce((acc, m) => acc + (m.cost || 0), 0)
      const impressions = targetList.reduce((acc, m) => acc + (m.impressions || 0), 0)
      const conversions = targetList.reduce((acc, m) => acc + (m.conversions || 0), 0)
      const conversas = targetList.reduce((acc, m) => acc + (m.conversas_iniciadas || 0), 0)
      const lpv = targetList.reduce((acc, m) => acc + (m.visualizacoes_lp || 0), 0)

      let realValor = 0
      const metricType = meta.metrica_principal.toLowerCase()

      if (metricType.includes('cpm')) {
        realValor = impressions > 0 ? (cost / impressions) * 1000 : 0
      } else if (
        metricType.includes('cpl') ||
        metricType.includes('lead') ||
        metricType.includes('conversão')
      ) {
        realValor = conversions > 0 ? cost / conversions : 0
      } else if (metricType.includes('conversa')) {
        realValor = conversas > 0 ? cost / conversas : conversions > 0 ? cost / conversions : 0
      } else if (metricType.includes('visualizacao') || metricType.includes('lp')) {
        realValor = lpv > 0 ? cost / lpv : 0
      } else {
        realValor = conversions > 0 ? cost / conversions : 0
      }

      // In cost metrics, lower is better (real <= meta is good/green)
      const isGood = realValor > 0 && realValor <= meta.meta_valor
      const percentDiff =
        meta.meta_valor > 0 ? ((realValor - meta.meta_valor) / meta.meta_valor) * 100 : 0

      return {
        id: meta.id,
        plataforma: meta.plataforma,
        objetivo_tipo: meta.objetivo_tipo,
        metrica_principal: meta.metrica_principal,
        meta_valor: meta.meta_valor,
        real_valor: realValor,
        unidade: meta.unidade,
        isGood,
        percentDiff,
        observacao: meta.observacao,
      }
    })
  }, [metas, currentPeriodMetrics])

  if (!isLoading && metrics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-4">
          <FileSpreadsheet className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Nenhum dado encontrado</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-6">
          Importe sua primeira planilha no modelo Angelus (ou relatório do Meta/Google Ads) para
          visualizar métricas e metas consolidadas.
        </p>
        <Button
          onClick={() => navigate('/importar')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-600/30"
        >
          <Upload className="mr-2 h-4 w-4" />
          Importar primeira planilha
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 transition-opacity duration-200">
      {/* 6 KPI Cards (Including Conversas Iniciadas and Visualizações LP from Angelus) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Gasto Total"
          value={totalCostCurrent}
          previousValue={totalCostPrev}
          type="currency"
          icon="cost"
          color="#6366F1"
          sparklineData={costSparkline}
        />
        <KpiCard
          title="Alcance Total"
          value={totalReachCurrent}
          previousValue={totalReachPrev}
          type="compact"
          icon="reach"
          color="#3B82F6"
          sparklineData={reachSparkline}
        />
        <KpiCard
          title="Cliques no Link"
          value={totalClicksCurrent}
          previousValue={totalClicksPrev}
          type="number"
          icon="clicks"
          color="#F59E0B"
          sparklineData={clicksSparkline}
        />
        <KpiCard
          title="CPC Médio"
          value={cpcCurrent}
          previousValue={cpcPrev}
          type="cpc"
          icon="cpc"
          color="#10B981"
          sparklineData={cpcSparkline}
        />
        <KpiCard
          title="Conversas WhatsApp"
          value={totalConversasCurrent}
          previousValue={totalConversasPrev}
          type="number"
          icon="conversas"
          color="#10B981"
          sparklineData={conversasSparkline}
        />
        <KpiCard
          title="Visualizações LP"
          value={totalLpvCurrent}
          previousValue={totalLpvPrev}
          type="number"
          icon="lpv"
          color="#8B5CF6"
          sparklineData={lpvSparkline}
        />
      </div>

      {/* Metas vs Realizado Section (Based on metas collection) */}
      {metasVsRealizado.length > 0 && (
        <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Metas vs. Realizado (Modelo Angelus)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Comparativo de custo unitário real vs meta planejada por objetivo
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/metas')}
                className="text-xs border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                Gerenciar Metas
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {metasVsRealizado.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 p-4 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          className={`text-[9px] px-1.5 py-0 ${
                            item.plataforma === 'meta'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.plataforma === 'meta' ? 'Meta' : 'Google'}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-800 truncate max-w-[140px]">
                          {item.objetivo_tipo}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">
                        {item.metrica_principal}
                      </p>
                    </div>

                    <Badge
                      className={`text-[10px] font-semibold ${
                        item.real_valor === 0
                          ? 'bg-slate-100 text-slate-500'
                          : item.isGood
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border-rose-200'
                      }`}
                    >
                      {item.real_valor === 0
                        ? 'Sem dados'
                        : item.isGood
                          ? 'Dentro da meta'
                          : 'Abaixo da meta'}
                    </Badge>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-baseline justify-between text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Realizado</span>
                      <strong
                        className={`text-sm ${
                          item.real_valor === 0
                            ? 'text-slate-400'
                            : item.isGood
                              ? 'text-emerald-700 font-bold'
                              : 'text-rose-600 font-bold'
                        }`}
                      >
                        {item.real_valor > 0 ? formatCurrencyBRL(item.real_valor) : '—'}
                      </strong>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-sans">
                        Meta Inicial
                      </span>
                      <span className="text-slate-600 font-medium">
                        {formatCurrencyBRL(item.meta_valor)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Row 1 Charts: Custo ao longo do tempo + Alcance ao longo do tempo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Custo ao longo do tempo */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Custo ao Longo do Tempo</h3>
                <p className="text-xs text-slate-500">Investimento diário comparativo</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Meta
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Google
                </span>
              </div>
            </div>

            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dailyChartData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="metaCostGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="googleCostGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `R$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val: any, name: any) => [
                      formatCurrencyBRL(Number(val) || 0),
                      name === 'metaCost' ? 'Meta Ads' : 'Google Ads',
                    ]}
                    labelFormatter={(label) => `Dia: ${label}`}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '0.75rem',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="metaCost"
                    name="metaCost"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#metaCostGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="googleCost"
                    name="googleCost"
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    fill="url(#googleCostGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Alcance ao longo do tempo */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Alcance ao Longo do Tempo</h3>
                <p className="text-xs text-slate-500">Pessoas únicas impactadas por dia</p>
              </div>
              <Badge variant="outline" className="text-xs font-normal text-blue-700 bg-blue-50">
                Meta Ads
              </Badge>
            </div>

            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyChartData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                >
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactNumber(v)}
                  />
                  <Tooltip
                    formatter={(val: any) => [formatNumberBR(Number(val) || 0), 'Alcance']}
                    labelFormatter={(label) => `Dia: ${label}`}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '0.75rem',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="metaReach"
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                    name="Alcance Meta"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Distribuição por plataforma + Top Campanhas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribuição de Investimento */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Distribuição por Plataforma</h3>
              <p className="text-xs text-slate-500">Proporção de verba entre canais</p>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center justify-around gap-6">
              {/* Donut with Total in Center */}
              <div className="relative h-56 w-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={platformSplit}
                      innerRadius={65}
                      outerRadius={88}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {platformSplit.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => formatCurrencyBRL(Number(val) || 0)}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '0.75rem',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total</span>
                  <span className="text-sm font-extrabold text-slate-900 font-mono">
                    {formatCompactNumber(totalCostCurrent)}
                  </span>
                </div>
              </div>

              {/* Legend List */}
              <div className="space-y-4 w-full sm:w-52">
                {platformSplit.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-slate-100 p-3 bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-bold text-slate-900">{item.percent.toFixed(1)}%</span>
                    </div>
                    <p className="text-xs font-mono font-medium text-slate-600 pl-4.5">
                      {formatCurrencyBRL(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Campanhas por Investimento */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Top Campanhas por Investimento</h3>
                <p className="text-xs text-slate-500">As 5 campanhas de maior volume</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/campanhas')}
                className="text-xs text-indigo-600 hover:text-indigo-800"
              >
                Ver todas
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="mt-4 space-y-3.5">
              {topCampaigns.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Nenhuma campanha no período.
                </p>
              ) : (
                topCampaigns.map((camp, idx) => {
                  const percentOfTotal =
                    totalCostCurrent > 0 ? (camp.spend / totalCostCurrent) * 100 : 0
                  return (
                    <div key={camp.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0 max-w-[70%]">
                          <span className="font-bold text-slate-400 font-mono text-[11px]">
                            #{idx + 1}
                          </span>
                          <Badge
                            className={`text-[9px] px-1.5 py-0 shrink-0 ${
                              camp.platform === 'meta'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {camp.platform === 'meta' ? 'Meta' : 'Google'}
                          </Badge>
                          {camp.estado && (
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1 py-0 bg-slate-50 font-mono shrink-0"
                            >
                              {camp.estado}
                            </Badge>
                          )}
                          <span className="font-medium text-slate-800 truncate">{camp.name}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900">
                          {formatCurrencyBRL(camp.spend)}
                        </span>
                      </div>
                      {/* Bar progress */}
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            camp.platform === 'meta' ? 'bg-blue-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, percentOfTotal * 1.8)}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: 3 Columns — Projeção Resumida, Últimas Importações, Insights IA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projeção Resumida */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Projeção Próximos 30d</h3>
                    <p className="text-[11px] text-slate-500">Estimativa baseada no histórico</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500 font-medium">Investimento Estimado</p>
                  <p className="text-xl font-bold text-slate-900 font-mono mt-0.5">
                    {formatCurrencyBRL(totalCostCurrent * 1.05)}
                  </p>
                  <span className="text-[10px] text-emerald-600 font-medium">
                    +5.0% cenário de estabilidade
                  </span>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500 font-medium">Alcance Estimado</p>
                  <p className="text-xl font-bold text-slate-900 font-mono mt-0.5">
                    {formatCompactNumber(totalReachCurrent * 1.08)}
                  </p>
                  <span className="text-[10px] text-blue-600 font-medium">
                    +8.0% com otimização de criativos
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/projecoes')}
              className="mt-4 w-full border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-medium"
            >
              Ver Projeções Completas
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>

        {/* Últimas Importações */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Últimas Importações</h3>
                    <p className="text-[11px] text-slate-500">Histórico de arquivos .xlsx</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/importar')}
                  className="h-7 text-xs text-indigo-600 hover:text-indigo-800"
                >
                  Importar
                </Button>
              </div>

              <div className="mt-4 space-y-2.5">
                {recentImports.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Nenhuma importação ainda.
                  </p>
                ) : (
                  recentImports.slice(0, 4).map((imp) => (
                    <div
                      key={imp.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Badge
                          className={`text-[9px] px-1.5 py-0 ${
                            imp.platform === 'meta'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {imp.platform === 'meta' ? 'Meta' : 'Google'}
                        </Badge>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate max-w-[140px]">
                            {imp.filename}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {imp.rows_imported} linhas • {formatDateBR(imp.created)}
                          </p>
                        </div>
                      </div>

                      <Badge
                        variant="secondary"
                        className="text-[10px] bg-emerald-100 text-emerald-800 shrink-0"
                      >
                        Concluído
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/importar')}
              className="mt-4 w-full text-xs text-slate-600 hover:text-slate-900"
            >
              Ver assistente de importação
            </Button>
          </CardContent>
        </Card>

        {/* Insights IA */}
        <AiInsightsCard periodDays={periodDays} />
      </div>
    </div>
  )
}
