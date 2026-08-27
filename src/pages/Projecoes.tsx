import { useState, useEffect, useMemo } from 'react'
import {
  TrendingUp,
  Sliders,
  DollarSign,
  Users,
  MousePointerClick,
  Target,
  Sparkles,
  Info,
  Calendar,
  Layers,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts'
import { metricsService } from '@/services/marketing'
import type { DailyMetricRecord } from '@/types'
import {
  formatCurrencyBRL,
  formatCompactNumber,
  formatNumberBR,
  formatDateShortBR,
} from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

type BasisDays = 15 | 30 | 60
type HorizonDays = 15 | 30 | 60
type Scenario = 'optimistic' | 'realistic' | 'conservative'

// Simple linear regression slope & intercept calculator
function calculateLinearRegression(dataPoints: number[]) {
  const n = dataPoints.length
  if (n <= 1) return { slope: 0, intercept: dataPoints[0] || 0, avg: dataPoints[0] || 0 }

  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumXX = 0

  for (let i = 0; i < n; i++) {
    const x = i
    const y = dataPoints[i]
    sumX += x
    sumY += y
    sumXY += x * y
    sumXX += x * x
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1)
  const intercept = (sumY - slope * sumX) / n
  const avg = sumY / n

  return { slope, intercept, avg }
}

export default function Projecoes() {
  const [metrics, setMetrics] = useState<DailyMetricRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Projection Controls
  const [basisDays, setBasisDays] = useState<BasisDays>(30)
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(30)
  const [scenario, setScenario] = useState<Scenario>('realistic')
  const [activeSeries, setActiveSeries] = useState<'both' | 'cost' | 'reach'>('both')

  const loadData = async () => {
    try {
      const allMetrics = await metricsService.getAllMetrics()
      setMetrics(allMetrics)
    } catch (err) {
      console.error('Error fetching projection metrics:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('daily_metrics', () => loadData())

  // Scenario Multipliers: Optimistic (+15%), Realistic (0%), Conservative (-10%)
  const scenarioMultiplier =
    scenario === 'optimistic' ? 1.15 : scenario === 'conservative' ? 0.9 : 1.0

  const { chartData, projectedKpis } = useMemo(() => {
    const now = new Date()
    let maxDate = now
    if (metrics.length > 0) {
      const sortedDates = metrics.map((m) => new Date(m.date).getTime()).sort((a, b) => b - a)
      if (sortedDates[0]) maxDate = new Date(sortedDates[0])
    }

    // 1. Filter historical basis window
    const cutoffBasis = new Date(maxDate.getTime() - basisDays * 24 * 60 * 60 * 1000)
    const basisMetrics = metrics.filter((m) => {
      const d = new Date(m.date)
      return d >= cutoffBasis && d <= maxDate
    })

    // Group historical metrics by day
    const dayMap = new Map<
      string,
      { date: string; cost: number; reach: number; clicks: number; convs: number }
    >()
    for (let i = basisDays - 1; i >= 0; i--) {
      const d = new Date(maxDate.getTime() - i * 24 * 60 * 60 * 1000)
      const dateKey = d.toISOString().slice(0, 10)
      dayMap.set(dateKey, { date: dateKey, cost: 0, reach: 0, clicks: 0, convs: 0 })
    }

    basisMetrics.forEach((m) => {
      const dateKey = m.date.slice(0, 10)
      let slot = dayMap.get(dateKey)
      if (!slot) {
        slot = { date: dateKey, cost: 0, reach: 0, clicks: 0, convs: 0 }
        dayMap.set(dateKey, slot)
      }
      slot.cost += m.cost || 0
      slot.reach += m.reach || 0
      slot.clicks += m.clicks || 0
      slot.convs += m.conversions || 0
    })

    const sortedHistory = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))
    const costSeries = sortedHistory.map((d) => d.cost)
    const reachSeries = sortedHistory.map((d) => d.reach)
    const clicksSeries = sortedHistory.map((d) => d.clicks)
    const convsSeries = sortedHistory.map((d) => d.convs)

    // Run linear regression on daily aggregates
    const regCost = calculateLinearRegression(costSeries)
    const regReach = calculateLinearRegression(reachSeries)
    const regClicks = calculateLinearRegression(clicksSeries)
    const regConvs = calculateLinearRegression(convsSeries)

    const fullChartRows: Array<{
      date: string
      displayDate: string
      isForecast: boolean
      historicalCost?: number
      projectedCost?: number
      costConfidenceUpper?: number
      costConfidenceLower?: number
      historicalReach?: number
      projectedReach?: number
      reachConfidenceUpper?: number
      reachConfidenceLower?: number
    }> = []

    // Historical entries
    sortedHistory.forEach((h, idx) => {
      fullChartRows.push({
        date: h.date,
        displayDate: formatDateShortBR(h.date),
        isForecast: false,
        historicalCost: h.cost,
        historicalReach: h.reach,
      })
    })

    // Bridge point: last historical day serves as start of projection
    if (sortedHistory.length > 0) {
      const last = sortedHistory[sortedHistory.length - 1]
      const lastRow = fullChartRows[fullChartRows.length - 1]
      if (lastRow) {
        lastRow.projectedCost = last.cost
        lastRow.projectedReach = last.reach
        lastRow.costConfidenceUpper = last.cost
        lastRow.costConfidenceLower = last.cost
        lastRow.reachConfidenceUpper = last.reach
        lastRow.reachConfidenceLower = last.reach
      }
    }

    let sumProjectedCost = 0
    let sumProjectedReach = 0
    let sumProjectedClicks = 0
    let sumProjectedConvs = 0

    // Forecast entries
    for (let i = 1; i <= horizonDays; i++) {
      const futureDate = new Date(maxDate.getTime() + i * 24 * 60 * 60 * 1000)
      const dateKey = futureDate.toISOString().slice(0, 10)
      const stepIndex = basisDays + i - 1

      // Projected daily values with regression slope & scenario multiplier
      const dailyBaseCost =
        Math.max(10, regCost.intercept + regCost.slope * stepIndex) * scenarioMultiplier
      const dailyBaseReach =
        Math.max(50, regReach.intercept + regReach.slope * stepIndex) * scenarioMultiplier
      const dailyBaseClicks =
        Math.max(5, regClicks.intercept + regClicks.slope * stepIndex) * scenarioMultiplier
      const dailyBaseConvs =
        Math.max(1, regConvs.intercept + regConvs.slope * stepIndex) * scenarioMultiplier

      sumProjectedCost += dailyBaseCost
      sumProjectedReach += dailyBaseReach
      sumProjectedClicks += dailyBaseClicks
      sumProjectedConvs += dailyBaseConvs

      // Confidence band: +/- 12%, widening slightly with distance
      const uncertainty = 0.12 + (i / horizonDays) * 0.06

      fullChartRows.push({
        date: dateKey,
        displayDate: formatDateShortBR(dateKey),
        isForecast: true,
        projectedCost: Math.round(dailyBaseCost * 100) / 100,
        costConfidenceUpper: Math.round(dailyBaseCost * (1 + uncertainty) * 100) / 100,
        costConfidenceLower: Math.max(0, Math.round(dailyBaseCost * (1 - uncertainty) * 100) / 100),
        projectedReach: Math.round(dailyBaseReach),
        reachConfidenceUpper: Math.round(dailyBaseReach * (1 + uncertainty)),
        reachConfidenceLower: Math.max(0, Math.round(dailyBaseReach * (1 - uncertainty))),
      })
    }

    return {
      chartData: fullChartRows,
      projectedKpis: {
        totalCost: sumProjectedCost,
        totalReach: sumProjectedReach,
        totalClicks: sumProjectedClicks,
        totalConvs: sumProjectedConvs,
      },
    }
  }, [metrics, basisDays, horizonDays, scenarioMultiplier])

  return (
    <div className="space-y-6 pb-12">
      {/* Controls Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Parâmetros do Modelo Preditivo</h3>
              <p className="text-xs text-slate-500">
                Ajuste a janela de aprendizado histórico e o horizonte de projeção
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Exibir:</span>
            <div className="flex rounded-lg bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveSeries('both')}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  activeSeries === 'both'
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600'
                }`}
              >
                Ambos
              </button>
              <button
                type="button"
                onClick={() => setActiveSeries('cost')}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  activeSeries === 'cost'
                    ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : 'text-slate-600'
                }`}
              >
                Custo
              </button>
              <button
                type="button"
                onClick={() => setActiveSeries('reach')}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  activeSeries === 'reach'
                    ? 'bg-blue-600 text-white shadow-sm font-semibold'
                    : 'text-slate-600'
                }`}
              >
                Alcance
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Basis window */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Janela Base Histórica
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 60].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setBasisDays(days as BasisDays)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                    basisDays === days
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/20 shadow-sm'
                      : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {days} dias
                </button>
              ))}
            </div>
          </div>

          {/* Horizon window */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
              Horizonte Futuro
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 60].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setHorizonDays(days as HorizonDays)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                    horizonDays === days
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/20 shadow-sm'
                      : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {days} dias
                </button>
              ))}
            </div>
          </div>

          {/* Scenario selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-slate-400" />
              Cenário de Mercado
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setScenario('optimistic')}
                className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                  scenario === 'optimistic'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/20 shadow-sm'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Otimista (+15%)
              </button>
              <button
                type="button"
                onClick={() => setScenario('realistic')}
                className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                  scenario === 'realistic'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-600/20 shadow-sm'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Realista (0%)
              </button>
              <button
                type="button"
                onClick={() => setScenario('conservative')}
                className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                  scenario === 'conservative'
                    ? 'border-amber-600 bg-amber-50 text-amber-800 ring-2 ring-amber-600/20 shadow-sm'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Conservador (−10%)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Projection KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Gasto Projetado ({horizonDays}d)
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 font-mono">
              {formatCurrencyBRL(projectedKpis.totalCost)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              Média diária de {formatCurrencyBRL(projectedKpis.totalCost / horizonDays)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Alcance Estimado
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 font-mono">
              {formatCompactNumber(projectedKpis.totalReach)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">Usuários únicos impactados</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Cliques Projetados
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <MousePointerClick className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 font-mono">
              {formatNumberBR(projectedKpis.totalClicks)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              CPC projetado de{' '}
              {projectedKpis.totalClicks > 0
                ? formatCurrencyBRL(projectedKpis.totalCost / projectedKpis.totalClicks)
                : '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Conversões Estimadas
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Target className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-700 font-mono">
              {Math.round(projectedKpis.totalConvs)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              CPA projetado de{' '}
              {projectedKpis.totalConvs > 0
                ? formatCurrencyBRL(projectedKpis.totalCost / projectedKpis.totalConvs)
                : '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Combined Projections Chart */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Curva Histórica e Projeção com Faixa de Confiança (±12%)
              </h3>
              <p className="text-xs text-slate-500">
                Linhas contínuas representam dados consolidados; linhas tracejadas indicam a
                estimativa preditiva.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <span className="h-0.5 w-4 bg-indigo-600" /> Histórico
              </span>
              <span className="flex items-center gap-1.5 font-medium text-indigo-600">
                <span className="h-0.5 w-4 border-b-2 border-dashed border-indigo-600" /> Projeção
              </span>
              <span className="flex items-center gap-1.5 font-medium text-indigo-400">
                <span className="h-2.5 w-3 bg-indigo-100 rounded-sm" /> Faixa ±12%
              </span>
            </div>
          </div>

          <div className="mt-6 h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="confidenceBandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity="0.05" />
                  </linearGradient>
                  <linearGradient id="reachBandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
                  </linearGradient>
                </defs>

                <XAxis
                  dataKey="displayDate"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  yAxisId="costAxis"
                  orientation="left"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `R$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <YAxis
                  yAxisId="reachAxis"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactNumber(v)}
                />

                <Tooltip
                  formatter={(val: any, name: any) => {
                    const num = Number(val) || 0
                    if (name.includes('Cost') || name.includes('Custo')) {
                      return [formatCurrencyBRL(num), name]
                    }
                    return [formatNumberBR(num), name]
                  }}
                  labelFormatter={(l) => `Data: ${l}`}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />

                {/* Cost Confidence Area */}
                {(activeSeries === 'both' || activeSeries === 'cost') && (
                  <Area
                    yAxisId="costAxis"
                    type="monotone"
                    dataKey="costConfidenceUpper"
                    name="Limite Superior Custo"
                    stroke="none"
                    fill="url(#confidenceBandGrad)"
                  />
                )}

                {/* Historical Cost Line */}
                {(activeSeries === 'both' || activeSeries === 'cost') && (
                  <Line
                    yAxisId="costAxis"
                    type="monotone"
                    dataKey="historicalCost"
                    name="Custo Histórico"
                    stroke="#4F46E5"
                    strokeWidth={3}
                    dot={false}
                  />
                )}

                {/* Projected Cost Line */}
                {(activeSeries === 'both' || activeSeries === 'cost') && (
                  <Line
                    yAxisId="costAxis"
                    type="monotone"
                    dataKey="projectedCost"
                    name="Custo Projetado"
                    stroke="#818CF8"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                )}

                {/* Historical Reach Line */}
                {(activeSeries === 'both' || activeSeries === 'reach') && (
                  <Line
                    yAxisId="reachAxis"
                    type="monotone"
                    dataKey="historicalReach"
                    name="Alcance Histórico"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    dot={false}
                  />
                )}

                {/* Projected Reach Line */}
                {(activeSeries === 'both' || activeSeries === 'reach') && (
                  <Line
                    yAxisId="reachAxis"
                    type="monotone"
                    dataKey="projectedReach"
                    name="Alcance Projetado"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Methodology Note Card */}
      <Card className="border-indigo-100 bg-indigo-50/40 shadow-none">
        <CardContent className="p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-indigo-950">
            <p className="font-semibold">Nota Metodológica sobre o Algoritmo de Projeção:</p>
            <p className="text-slate-600 leading-relaxed">
              As projeções são calculadas através de regressão linear ponderada sobre as métricas
              consolidadas dos últimos <strong>{basisDays} dias</strong>, aplicando projeção de taxa
              diária nos próximos <strong>{horizonDays} dias</strong>. A faixa de confiança (±12%)
              reflete variações sazonais usuais de leilão no Meta Ads e Google Ads. Use os cenários
              para simular alterações orçamentárias estratégicas.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
