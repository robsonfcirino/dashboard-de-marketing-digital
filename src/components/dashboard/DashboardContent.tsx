import { useState, useMemo } from 'react'
import {
  TrendingUp,
  DollarSign,
  Users,
  MousePointerClick,
  FileCheck,
  Percent,
  MessageCircle,
  Eye,
  Layers,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { KpiCard } from './KpiCard'
import { AiInsightsCard } from './AiInsightsCard'
import type { DailyMetricRecord, MetaRecord, PlatformType } from '@/types'
import {
  formatCurrencyBRL,
  formatCompactNumber,
  formatNumberBR,
  formatDateShortBR,
} from '@/lib/excel/formatters'

interface DashboardContentProps {
  metrics: DailyMetricRecord[]
  metas: MetaRecord[]
  isLoading: boolean
  daysRange: number
  setDaysRange: (days: number) => void
  onRefresh: () => void
}

export default function DashboardContent({
  metrics,
  metas,
  isLoading,
  daysRange,
  setDaysRange,
  onRefresh,
}: DashboardContentProps) {
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformType>('all')
  const [stateFilter, setStateFilter] = useState<string>('all')

  // Filter metrics
  const filteredMetrics = useMemo(() => {
    return metrics.filter((m) => {
      if (platformFilter !== 'all' && m.platform !== platformFilter) return false
      if (stateFilter !== 'all') {
        const estado = m.expand?.campaign?.estado
        if (estado !== stateFilter) return false
      }
      return true
    })
  }, [metrics, platformFilter, stateFilter])

  // Aggregate Totals
  const totals = useMemo(() => {
    let spend = 0
    let impressions = 0
    let reach = 0
    let clicks = 0
    let conversions = 0
    let conversas = 0
    let lpv = 0

    filteredMetrics.forEach((m) => {
      spend += m.cost || 0
      impressions += m.impressions || 0
      reach += m.reach || 0
      clicks += m.clicks || 0
      conversions += m.conversions || 0
      conversas += m.conversas_iniciadas || 0
      lpv += m.visualizacoes_lp || 0
    })

    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0
    const cpc = clicks > 0 ? spend / clicks : 0
    const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0
    const cpl = conversions > 0 ? spend / conversions : 0
    const costPerConv = conversas > 0 ? spend / conversas : 0
    const costPerLpv = lpv > 0 ? spend / lpv : 0

    return {
      spend,
      impressions,
      reach,
      clicks,
      conversions,
      conversas,
      lpv,
      ctr,
      cpc,
      cpm,
      cpl,
      costPerConv,
      costPerLpv,
    }
  }, [filteredMetrics])

  // Time series chart grouping by date
  const chartData = useMemo(() => {
    const map = new Map<
      string,
      {
        date: string
        metaSpend: number
        googleSpend: number
        totalSpend: number
        clicks: number
        conversions: number
        conversas: number
      }
    >()

    filteredMetrics.forEach((m) => {
      const dateKey = m.date.slice(0, 10)
      if (!map.has(dateKey)) {
        map.set(dateKey, {
          date: dateKey,
          metaSpend: 0,
          googleSpend: 0,
          totalSpend: 0,
          clicks: 0,
          conversions: 0,
          conversas: 0,
        })
      }
      const item = map.get(dateKey)!
      if (m.platform === 'meta') {
        item.metaSpend += m.cost || 0
      } else {
        item.googleSpend += m.cost || 0
      }
      item.totalSpend += m.cost || 0
      item.clicks += m.clicks || 0
      item.conversions += m.conversions || 0
      item.conversas += m.conversas_iniciadas || 0
    })

    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => ({
        ...item,
        formattedDate: formatDateShortBR(item.date),
      }))
  }, [filteredMetrics])

  // Breakdown by Objective / Campaign Type (DASHBOARD_OBJETIVOS representation)
  const objectiveBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string
        platform: PlatformType
        objective: string
        spend: number
        impressions: number
        reach: number
        clicks: number
        lpv: number
        conversions: number
        conversas: number
      }
    >()

    filteredMetrics.forEach((m) => {
      const camp = m.expand?.campaign
      const obj =
        camp?.objective ||
        camp?.tipo_campanha ||
        (m.platform === 'meta' ? 'Meta Ads' : 'Google Ads')
      const key = `${m.platform}___${obj}`

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          platform: m.platform,
          objective: obj,
          spend: 0,
          impressions: 0,
          reach: 0,
          clicks: 0,
          lpv: 0,
          conversions: 0,
          conversas: 0,
        })
      }

      const g = groups.get(key)!
      g.spend += m.cost || 0
      g.impressions += m.impressions || 0
      g.reach += m.reach || 0
      g.clicks += m.clicks || 0
      g.lpv += m.visualizacoes_lp || 0
      g.conversions += m.conversions || 0
      g.conversas += m.conversas_iniciadas || 0
    })

    return Array.from(groups.values()).map((g) => {
      // Find matching target from metas
      const target = metas.find(
        (t) =>
          t.plataforma === g.platform &&
          t.objetivo_tipo.toLowerCase().trim() === g.objective.toLowerCase().trim(),
      )

      let primaryMetricName = target?.metrica_principal || 'Custo'
      let primaryValue = 0

      if (g.platform === 'meta') {
        if (g.objective.toLowerCase().includes('alcance')) {
          primaryMetricName = 'CPM'
          primaryValue = g.impressions > 0 ? (g.spend / g.impressions) * 1000 : 0
        } else if (
          g.objective.toLowerCase().includes('lp') ||
          g.objective.toLowerCase().includes('tráfego para lp')
        ) {
          primaryMetricName = 'Custo por visualização LP'
          primaryValue = g.lpv > 0 ? g.spend / g.lpv : 0
        } else if (g.objective.toLowerCase().includes('whatsapp')) {
          primaryMetricName = 'Custo por conversa'
          primaryValue = g.conversas > 0 ? g.spend / g.conversas : 0
        } else if (g.objective.toLowerCase().includes('cadastro')) {
          primaryMetricName = 'CPL'
          primaryValue = g.conversions > 0 ? g.spend / g.conversions : 0
        } else {
          primaryMetricName = target?.metrica_principal || 'CPL'
          primaryValue = g.conversions > 0 ? g.spend / g.conversions : 0
        }
      } else {
        primaryMetricName = target?.metrica_principal || 'Custo por conversão'
        primaryValue = g.conversions > 0 ? g.spend / g.conversions : 0
      }

      const targetValue = target?.meta_valor || 0
      const isWithinTarget =
        targetValue > 0 ? (primaryValue > 0 ? primaryValue <= targetValue : true) : null

      return {
        ...g,
        primaryMetricName,
        primaryValue,
        targetValue,
        isWithinTarget,
      }
    })
  }, [filteredMetrics, metas])

  return (
    <div className="space-y-6 pb-12">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* Platform selection pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setPlatformFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas as Mídias
          </button>
          <button
            type="button"
            onClick={() => setPlatformFilter('meta')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'meta'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Meta Ads
          </button>
          <button
            type="button"
            onClick={() => setPlatformFilter('google')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              platformFilter === 'google'
                ? 'bg-amber-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Google Ads
          </button>
        </div>

        {/* State filter & Period Selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {['all', 'PR', 'SC', 'RS'].map((uf) => (
              <button
                key={uf}
                type="button"
                onClick={() => setStateFilter(uf)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono font-medium transition-all ${
                  stateFilter === uf
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {uf === 'all' ? 'Todos UFs' : uf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setDaysRange(days)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  daysRange === days
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
        <KpiCard
          title="Investimento Total"
          value={formatCurrencyBRL(totals.spend)}
          subtitle="Valor gasto consolidado"
          icon={DollarSign}
          color="indigo"
        />
        <KpiCard
          title="Impressões"
          value={formatCompactNumber(totals.impressions)}
          subtitle={`CPM: ${formatCurrencyBRL(totals.cpm)}`}
          icon={Eye}
          color="blue"
        />
        <KpiCard
          title="Alcance (Meta)"
          value={formatCompactNumber(totals.reach)}
          subtitle="Usuários únicos"
          icon={Users}
          color="cyan"
        />
        <KpiCard
          title="Cliques no Link"
          value={formatCompactNumber(totals.clicks)}
          subtitle={`CTR: ${formatNumberBR(totals.ctr, 2)}%`}
          icon={MousePointerClick}
          color="amber"
        />
        <KpiCard
          title="Visualizações LP"
          value={formatCompactNumber(totals.lpv)}
          subtitle={`Custo/LPV: ${formatCurrencyBRL(totals.costPerLpv)}`}
          icon={TrendingUp}
          color="purple"
        />
        <KpiCard
          title="Leads / Conversões"
          value={formatCompactNumber(totals.conversions)}
          subtitle={`CPL: ${formatCurrencyBRL(totals.cpl)}`}
          icon={FileCheck}
          color="emerald"
        />
        <KpiCard
          title="Conversas Iniciadas"
          value={formatCompactNumber(totals.conversas)}
          subtitle={`Custo/Conv: ${formatCurrencyBRL(totals.costPerConv)}`}
          icon={MessageCircle}
          color="teal"
        />
      </div>

      {/* AI Insights Bar */}
      <AiInsightsCard
        metrics={filteredMetrics}
        metas={metas}
        totals={totals}
        daysRange={daysRange}
      />

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evolution Chart */}
        <Card className="lg:col-span-2 border-slate-200 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Evolução do Investimento por Mídia
                </h3>
                <p className="text-xs text-slate-500">Distribuição diária de investimento</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  Meta Ads
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Google Ads
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorGoogle" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="formattedDate" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip
                    formatter={(v: number) => formatCurrencyBRL(v)}
                    labelFormatter={(label) => `Data: ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="metaSpend"
                    name="Meta Ads"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorMeta)"
                  />
                  <Area
                    type="monotone"
                    dataKey="googleSpend"
                    name="Google Ads"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorGoogle)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Volume: Leads & Conversas */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-1">Resultados & Engajamento</h3>
            <p className="text-xs text-slate-500 mb-4">Volume diário de cadastros e conversas</p>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="formattedDate" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip labelFormatter={(label) => `Data: ${label}`} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="conversions"
                    name="Leads / Cadastros"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="conversas"
                    name="Conversas WhatsApp"
                    fill="#06b6d4"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* DASHBOARD_OBJETIVOS (Metas vs Realizado) */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Desempenho por Objetivo e Tipo de Campanha
            </h3>
            <p className="text-xs text-slate-500">
              Consolidado idêntico à aba <strong>DASHBOARD_OBJETIVOS</strong> comparado às metas
              configuradas
            </p>
          </div>
          <Badge variant="outline" className="text-[11px] bg-white text-slate-700 w-fit">
            Avaliação por Objetivo de Mídia
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">Plataforma</th>
                <th className="py-3 px-3.5">Objetivo / Tipo</th>
                <th className="py-3 px-3.5 text-right">Investimento</th>
                <th className="py-3 px-3.5 text-right">Impressões</th>
                <th className="py-3 px-3.5 text-right">Alcance</th>
                <th className="py-3 px-3.5 text-right">Cliques</th>
                <th className="py-3 px-3.5 text-right">LPV</th>
                <th className="py-3 px-3.5 text-right">Leads</th>
                <th className="py-3 px-3.5 text-right">Conversas</th>
                <th className="py-3 px-3.5">Métrica Principal</th>
                <th className="py-3 px-3.5 text-right">Realizado</th>
                <th className="py-3 px-3.5 text-right">Meta Angelus</th>
                <th className="py-3 px-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {objectiveBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-8 text-center text-slate-400">
                    Nenhum dado importado para o período selecionado.
                  </td>
                </tr>
              ) : (
                objectiveBreakdown.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <Badge
                        className={`text-[10px] ${
                          row.platform === 'meta'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {row.platform === 'meta' ? 'Meta Ads' : 'Google Ads'}
                      </Badge>
                    </td>

                    <td className="py-3 px-3.5 font-bold text-slate-900 whitespace-nowrap">
                      {row.objective}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrencyBRL(row.spend)}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {row.impressions > 0 ? formatNumberBR(row.impressions) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {row.reach > 0 ? formatNumberBR(row.reach) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {row.clicks > 0 ? formatNumberBR(row.clicks) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {row.lpv > 0 ? formatNumberBR(row.lpv) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {row.conversions > 0 ? formatNumberBR(row.conversions) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-emerald-700 font-medium">
                      {row.conversas > 0 ? formatNumberBR(row.conversas) : '—'}
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-slate-700 font-medium">
                      {row.primaryMetricName}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono font-bold text-indigo-700 whitespace-nowrap">
                      {row.primaryValue > 0 ? formatCurrencyBRL(row.primaryValue) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-500 whitespace-nowrap">
                      {row.targetValue > 0 ? `≤ ${formatCurrencyBRL(row.targetValue)}` : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      {row.isWithinTarget === true && (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                          Dentro da meta
                        </Badge>
                      )}
                      {row.isWithinTarget === false && (
                        <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-[10px]">
                          Abaixo da meta
                        </Badge>
                      )}
                      {row.isWithinTarget === null && (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
