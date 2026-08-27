import { useState, useEffect } from 'react'
import DashboardContent from '@/components/dashboard/DashboardContent'
import { metricsService, metasService } from '@/services/marketing'
import type { DailyMetricRecord, MetaRecord } from '@/types'
import { useRealtime } from '@/hooks/use-realtime'

export default function Index() {
  const [metrics, setMetrics] = useState<DailyMetricRecord[]>([])
  const [metas, setMetas] = useState<MetaRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [daysRange, setDaysRange] = useState<number>(30)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(endDate.getDate() - daysRange)

      const startStr = startDate.toISOString().slice(0, 10)
      const endStr = endDate.toISOString().slice(0, 10)

      const [metricsData, metasData] = await Promise.all([
        metricsService.getMetricsByDateRange(startStr, endStr),
        metasService.getAll(),
      ])

      setMetrics(metricsData)
      setMetas(metasData)
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [daysRange])

  useRealtime('daily_metrics', () => loadData())
  useRealtime('metas', () => loadData())

  return (
    <DashboardContent
      metrics={metrics}
      metas={metas}
      isLoading={isLoading}
      daysRange={daysRange}
      setDaysRange={setDaysRange}
      onRefresh={loadData}
    />
  )
}
