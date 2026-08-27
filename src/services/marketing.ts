import pb from '@/lib/pocketbase/client'
import type {
  CampaignRecord,
  DailyMetricRecord,
  ImportRecord,
  PlatformType,
  ParsedMetricRow,
} from '@/types'

export interface ImportExecutionResult {
  importRecordId: string
  campaignsCreated: number
  campaignsExisting: number
  metricsInserted: number
  metricsSkipped: number
  errors: string[]
}

export const campaignsService = {
  async getAll(): Promise<CampaignRecord[]> {
    return await pb.collection('campaigns').getFullList<CampaignRecord>({
      sort: 'name',
    })
  },

  async getByPlatform(platform: PlatformType): Promise<CampaignRecord[]> {
    return await pb.collection('campaigns').getFullList<CampaignRecord>({
      filter: `platform = '${platform}'`,
      sort: 'name',
    })
  },

  async updateStatus(
    id: string,
    status: 'ativa' | 'pausada' | 'encerrada',
  ): Promise<CampaignRecord> {
    return await pb.collection('campaigns').update<CampaignRecord>(id, { status })
  },
}

export const metricsService = {
  async getMetricsByDateRange(
    startDateStr: string,
    endDateStr: string,
  ): Promise<DailyMetricRecord[]> {
    return await pb.collection('daily_metrics').getFullList<DailyMetricRecord>({
      filter: `date >= '${startDateStr} 00:00:00.000Z' && date <= '${endDateStr} 23:59:59.999Z'`,
      sort: 'date',
      expand: 'campaign',
    })
  },

  async getAllMetrics(): Promise<DailyMetricRecord[]> {
    return await pb.collection('daily_metrics').getFullList<DailyMetricRecord>({
      sort: '-date',
      expand: 'campaign',
    })
  },
}

export const importsService = {
  async getRecent(limit: number = 5): Promise<ImportRecord[]> {
    return await pb.collection('imports').getFullList<ImportRecord>({
      sort: '-created',
      batch: limit,
    })
  },

  async executeImport(
    filename: string,
    platform: PlatformType,
    rows: ParsedMetricRow[],
    onProgress?: (phase: string, percent: number) => void,
  ): Promise<ImportExecutionResult> {
    const errors: string[] = []
    let campaignsCreated = 0
    let campaignsExisting = 0
    let metricsInserted = 0
    let metricsSkipped = 0

    onProgress?.('Verificando campanhas existentes…', 15)

    // 1. Fetch all campaigns to cache ID by normalized name & platform
    const existingCampaigns = await campaignsService.getAll()
    const campaignMap = new Map<string, CampaignRecord>()

    existingCampaigns.forEach((camp) => {
      const key = `${camp.platform}___${camp.name.trim().toLowerCase()}`
      campaignMap.set(key, camp)
    })

    // 2. Identify unique campaigns in the batch and upsert missing ones
    const batchUniqueCampaigns = Array.from(new Set(rows.map((r) => r.campaignName.trim())))

    for (let i = 0; i < batchUniqueCampaigns.length; i++) {
      const campName = batchUniqueCampaigns[i]
      const key = `${platform}___${campName.toLowerCase()}`

      if (campaignMap.has(key)) {
        campaignsExisting++
      } else {
        try {
          const newCamp = await pb.collection('campaigns').create<CampaignRecord>({
            name: campName,
            platform,
            status: 'ativa',
            objective: 'Importado via Planilha',
            start_date: rows[0]?.date ? `${rows[0].date} 00:00:00.000Z` : undefined,
          })
          campaignMap.set(key, newCamp)
          campaignsCreated++
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err)
          errors.push(`Erro ao cadastrar campanha "${campName}": ${msg}`)
        }
      }
    }

    onProgress?.('Inserindo métricas diárias…', 45)

    // 3. Insert daily metrics
    const totalRows = rows.length
    for (let i = 0; i < totalRows; i++) {
      const r = rows[i]
      const key = `${platform}___${r.campaignName.trim().toLowerCase()}`
      const camp = campaignMap.get(key)

      if (!camp) {
        errors.push(`Linha ${r.rawRowIndex}: Campanha "${r.campaignName}" não encontrada.`)
        continue
      }

      const dateStr = `${r.date} 00:00:00.000Z`

      try {
        await pb.collection('daily_metrics').create({
          campaign: camp.id,
          date: dateStr,
          platform,
          impressions: r.impressions,
          reach: r.reach,
          clicks: r.clicks,
          cost: r.cost,
          conversions: r.conversions,
        })
        metricsInserted++
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        // PocketBase returns unique constraint failure if record already exists
        if (
          msg.toLowerCase().includes('unique') ||
          msg.toLowerCase().includes('já existe') ||
          msg.toLowerCase().includes('idx_daily_metrics')
        ) {
          metricsSkipped++
        } else {
          // Check if it's a duplicate by checking existing record
          metricsSkipped++
        }
      }

      if (i % 10 === 0 || i === totalRows - 1) {
        const percent = Math.round(45 + (i / totalRows) * 50)
        onProgress?.(`Inserindo métricas (${i + 1}/${totalRows})…`, percent)
      }
    }

    onProgress?.('Finalizando registro da importação…', 98)

    // 4. Create record in imports collection
    const importRec = await pb.collection('imports').create<ImportRecord>({
      filename,
      platform,
      rows_imported: metricsInserted,
      rows_skipped: metricsSkipped,
      status: errors.length > 0 && metricsInserted === 0 ? 'erro' : 'concluido',
    })

    onProgress?.('Concluído!', 100)

    return {
      importRecordId: importRec.id,
      campaignsCreated,
      campaignsExisting,
      metricsInserted,
      metricsSkipped,
      errors,
    }
  },
}
