import { useState, useEffect, useMemo } from 'react'
import {
  Search,
  Filter,
  Megaphone,
  CheckCircle2,
  PauseCircle,
  XCircle,
  ExternalLink,
  Layers,
  ArrowUpDown,
  Download,
  Plus,
  Target,
  FileSpreadsheet,
  MapPin,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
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
import { toast } from 'sonner'
import { campaignsService, metricsService } from '@/services/marketing'
import type { CampaignRecord, DailyMetricRecord, PlatformType, CampaignStatus } from '@/types'
import {
  formatCurrencyBRL,
  formatCompactNumber,
  formatNumberBR,
  formatDateBR,
} from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Campanhas() {
  const navigate = useNavigate()
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([])
  const [metrics, setMetrics] = useState<DailyMetricRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all')
  const [estadoFilter, setEstadoFilter] = useState<string>('all')

  const fetchData = async () => {
    try {
      const [allCampaigns, allMetrics] = await Promise.all([
        campaignsService.getAll(),
        metricsService.getAllMetrics(),
      ])
      setCampaigns(allCampaigns)
      setMetrics(allMetrics)
    } catch (err) {
      console.error('Erro ao carregar campanhas:', err)
      toast.error('Erro ao carregar listagem de campanhas.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  useRealtime('campaigns', () => fetchData())
  useRealtime('daily_metrics', () => fetchData())

  // Aggregate metrics per campaign
  const campaignStats = useMemo(() => {
    const statsMap = new Map<
      string,
      {
        cost: number
        reach: number
        impressions: number
        clicks: number
        conversions: number
        conversas: number
        lpv: number
      }
    >()

    metrics.forEach((m) => {
      const campId = m.campaign
      if (!campId) return

      const current = statsMap.get(campId) || {
        cost: 0,
        reach: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        conversas: 0,
        lpv: 0,
      }

      current.cost += m.cost || 0
      current.reach += m.reach || 0
      current.impressions += m.impressions || 0
      current.clicks += m.clicks || 0
      current.conversions += m.conversions || 0
      current.conversas += m.conversas_iniciadas || 0
      current.lpv += m.visualizacoes_lp || 0

      statsMap.set(campId, current)
    })

    return statsMap
  }, [metrics])

  // Extract unique states
  const uniqueEstados = useMemo(() => {
    const set = new Set<string>()
    campaigns.forEach((c) => {
      if (c.estado) set.add(c.estado.trim())
    })
    return Array.from(set).sort()
  }, [campaigns])

  // Filtered List
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((camp) => {
      const matchesSearch =
        camp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (camp.objective && camp.objective.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (camp.tipo_campanha &&
          camp.tipo_campanha.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (camp.conjunto_anuncios &&
          camp.conjunto_anuncios.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (camp.estado && camp.estado.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesPlatform = platformFilter === 'all' || camp.platform === platformFilter
      const matchesStatus = statusFilter === 'all' || camp.status === statusFilter
      const matchesEstado = estadoFilter === 'all' || camp.estado === estadoFilter

      return matchesSearch && matchesPlatform && matchesStatus && matchesEstado
    })
  }, [campaigns, searchTerm, platformFilter, statusFilter, estadoFilter])

  const handleStatusChange = async (campId: string, newStatus: CampaignStatus) => {
    try {
      await campaignsService.updateStatus(campId, newStatus)
      toast.success(`Status da campanha atualizado para ${newStatus}.`)
      setCampaigns((prev) => prev.map((c) => (c.id === campId ? { ...c, status: newStatus } : c)))
    } catch (err) {
      toast.error('Não foi possível alterar o status.')
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30">
            <Megaphone className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Gerenciamento de Campanhas</h2>
            <p className="text-xs text-slate-500">
              Acompanhe desempenho acumulado, estados de veiculação e objetivos (Modelo Angelus).
            </p>
          </div>
        </div>

        <Button
          onClick={() => navigate('/importar')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Importar Planilha
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar por campanha, objetivo, conjunto ou estado…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 text-xs h-9 bg-slate-50/50 border-slate-200 focus:bg-white"
          />
        </div>

        {/* Filter Selects */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Platform Filter */}
          <Select
            value={platformFilter}
            onValueChange={(val: 'all' | PlatformType) => setPlatformFilter(val)}
          >
            <SelectTrigger className="w-[140px] h-9 text-xs">
              <SelectValue placeholder="Plataforma" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                Todas Plataformas
              </SelectItem>
              <SelectItem value="meta" className="text-xs">
                Meta Ads
              </SelectItem>
              <SelectItem value="google" className="text-xs">
                Google Ads
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={statusFilter}
            onValueChange={(val: 'all' | CampaignStatus) => setStatusFilter(val)}
          >
            <SelectTrigger className="w-[130px] h-9 text-xs">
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

          {/* Estado Filter */}
          {uniqueEstados.length > 0 && (
            <Select value={estadoFilter} onValueChange={(val) => setEstadoFilter(val)}>
              <SelectTrigger className="w-[120px] h-9 text-xs">
                <SelectValue placeholder="Estado (UF)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  Todos Estados
                </SelectItem>
                {uniqueEstados.map((uf) => (
                  <SelectItem key={uf} value={uf} className="text-xs">
                    {uf}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Campaigns Table */}
      {!isLoading && filteredCampaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-4">
            <Megaphone className="h-8 w-8" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Nenhuma campanha encontrada</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
            Tente ajustar os filtros de busca ou importe uma nova planilha de mídia.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setSearchTerm('')
              setPlatformFilter('all')
              setStatusFilter('all')
              setEstadoFilter('all')
            }}
            className="text-xs"
          >
            Limpar Filtros
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Plataforma</th>
                  <th className="py-3 px-4">Campanha & Segmentação</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Objetivo / Tipo</th>
                  <th className="py-3 px-4 text-right">Investimento</th>
                  <th className="py-3 px-4 text-right">Cliques</th>
                  <th className="py-3 px-4 text-right">Conversas</th>
                  <th className="py-3 px-4 text-right">LPV</th>
                  <th className="py-3 px-4 text-right">Leads</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCampaigns.map((camp) => {
                  const stats = campaignStats.get(camp.id) || {
                    cost: 0,
                    reach: 0,
                    impressions: 0,
                    clicks: 0,
                    conversions: 0,
                    conversas: 0,
                    lpv: 0,
                  }

                  return (
                    <tr key={camp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          className={`text-[10px] ${
                            camp.platform === 'meta'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {camp.platform === 'meta' ? 'Meta Ads' : 'Google Ads'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 max-w-sm">
                        <p className="font-semibold text-slate-900 truncate">{camp.name}</p>
                        {camp.conjunto_anuncios && (
                          <p className="text-[10px] text-slate-400 truncate">
                            Conjunto: {camp.conjunto_anuncios}
                          </p>
                        )}
                        {camp.anuncio && (
                          <p className="text-[10px] text-slate-400 truncate">
                            Anúncio: {camp.anuncio}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {camp.estado ? (
                          <Badge variant="outline" className="text-[10px] bg-slate-50 font-mono">
                            <MapPin className="h-2.5 w-2.5 mr-1 text-slate-400" />
                            {camp.estado}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-indigo-50 text-indigo-700 font-medium"
                        >
                          {camp.objective || camp.tipo_campanha || 'Padrão'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrencyBRL(stats.cost)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-700 whitespace-nowrap">
                        {formatNumberBR(stats.clicks)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-emerald-700 font-medium whitespace-nowrap">
                        {stats.conversas > 0 ? formatNumberBR(stats.conversas) : '—'}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-violet-700 whitespace-nowrap">
                        {stats.lpv > 0 ? formatNumberBR(stats.lpv) : '—'}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {stats.conversions > 0 ? formatNumberBR(stats.conversions) : '0'}
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <Select
                          value={camp.status}
                          onValueChange={(val: CampaignStatus) => handleStatusChange(camp.id, val)}
                        >
                          <SelectTrigger className="h-7 text-[11px] w-[110px] mx-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativa" className="text-xs">
                              <span className="text-emerald-600 font-medium">● Ativa</span>
                            </SelectItem>
                            <SelectItem value="pausada" className="text-xs">
                              <span className="text-amber-600 font-medium">● Pausada</span>
                            </SelectItem>
                            <SelectItem value="encerrada" className="text-xs">
                              <span className="text-slate-400 font-medium">● Encerrada</span>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
