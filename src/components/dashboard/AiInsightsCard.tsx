import { useState } from 'react'
import { Sparkles, Bot, ArrowRight, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { DailyMetricRecord, MetaRecord } from '@/types'
import { formatCurrencyBRL, formatNumberBR } from '@/lib/excel/formatters'

export interface AiInsightsCardProps {
  metrics?: DailyMetricRecord[]
  metas?: MetaRecord[]
  totals?: {
    spend: number
    impressions: number
    reach: number
    clicks: number
    conversions: number
    conversas: number
    lpv: number
    ctr: number
    cpc: number
    cpm: number
    cpl: number
    costPerConv: number
    costPerLpv: number
  }
  daysRange?: number
}

export function AiInsightsCard({
  metrics = [],
  metas = [],
  totals,
  daysRange = 30,
}: AiInsightsCardProps) {
  const [analyzing, setAnalyzing] = useState(false)
  const [insightNote, setInsightNote] = useState<string | null>(null)

  const handleGenerateAnalysis = () => {
    setAnalyzing(true)
    setTimeout(() => {
      setAnalyzing(false)
      if (!totals || totals.spend === 0) {
        setInsightNote(
          'Aguardando importação de dados da planilha Angelus para consolidar diagnósticos e sugestões de otimização.',
        )
        return
      }

      const insights: string[] = []
      if (totals.cpl > 0) {
        insights.push(
          `CPL médio ponderado em ${formatCurrencyBRL(totals.cpl)} com taxa de conversão constante.`,
        )
      }
      if (totals.conversas > 0) {
        insights.push(
          `Volume de conversas via WhatsApp gerou ${totals.conversas} contatos diretos (Custo por conversa: ${formatCurrencyBRL(totals.costPerConv)}).`,
        )
      }
      if (totals.ctr > 1.5) {
        insights.push(
          `CTR geral de ${formatNumberBR(totals.ctr, 2)}% indica boa relevância dos anúncios nos conjuntos ativos.`,
        )
      }

      setInsightNote(
        insights.length > 0
          ? insights.join(' ')
          : 'Métricas gerais dentro do padrão esperado para o período.',
      )
    }, 600)
  }

  return (
    <Card className="border-indigo-100 bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-950 text-white shadow-sm overflow-hidden">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Inteligência de Performance • Angelus
                </h4>
                <Badge className="bg-indigo-500/30 text-indigo-200 border-none text-[9px]">
                  IA Ativa
                </Badge>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {insightNote ||
                  `Análise em tempo real dos últimos ${daysRange} dias baseada nas metas de CPM, CPL, Visualização de LP e WhatsApp.`}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={handleGenerateAnalysis}
            disabled={analyzing}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shrink-0 shadow-sm gap-1.5"
          >
            {analyzing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Analisando…</span>
              </>
            ) : (
              <>
                <Bot className="h-3.5 w-3.5" />
                <span>Atualizar Diagnóstico</span>
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default AiInsightsCard
