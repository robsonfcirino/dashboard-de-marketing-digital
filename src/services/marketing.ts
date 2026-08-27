import pb from '@/lib/pocketbase/client'
import type {
  CampaignRecord,
  DailyMetricRecord,
  ImportRecord,
  MetaRecord,
  PlatformType,
  ParsedMetricRow,
  AnaliseSemanalRecord,
  DiagnosticoRecord,
  TesteRecord,
  BenchmarkRecord,
  DesenvGabiRecord,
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

  async create(data: Partial<CampaignRecord>): Promise<CampaignRecord> {
    return await pb.collection('campaigns').create<CampaignRecord>(data)
  },

  async update(id: string, data: Partial<CampaignRecord>): Promise<CampaignRecord> {
    return await pb.collection('campaigns').update<CampaignRecord>(id, data)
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

export const metasService = {
  async getAll(): Promise<MetaRecord[]> {
    return await pb.collection('metas').getFullList<MetaRecord>({
      sort: 'plataforma,objetivo_tipo',
    })
  },

  async getByPlatform(platform: PlatformType): Promise<MetaRecord[]> {
    return await pb.collection('metas').getFullList<MetaRecord>({
      filter: `plataforma = '${platform}'`,
      sort: 'objetivo_tipo',
    })
  },

  async create(data: Omit<MetaRecord, 'id' | 'created' | 'updated'>): Promise<MetaRecord> {
    return await pb.collection('metas').create<MetaRecord>(data)
  },

  async update(id: string, data: Partial<MetaRecord>): Promise<MetaRecord> {
    return await pb.collection('metas').update<MetaRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('metas').delete(id)
  },
}

export const analiseSemanalService = {
  async getAll(): Promise<AnaliseSemanalRecord[]> {
    return await pb.collection('analise_semanal').getFullList<AnaliseSemanalRecord>({
      sort: '-data_analise,-created',
    })
  },

  async create(
    data: Omit<AnaliseSemanalRecord, 'id' | 'created' | 'updated'>,
  ): Promise<AnaliseSemanalRecord> {
    return await pb.collection('analise_semanal').create<AnaliseSemanalRecord>(data)
  },

  async update(id: string, data: Partial<AnaliseSemanalRecord>): Promise<AnaliseSemanalRecord> {
    return await pb.collection('analise_semanal').update<AnaliseSemanalRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('analise_semanal').delete(id)
  },
}

export const diagnosticosService = {
  async getAll(): Promise<DiagnosticoRecord[]> {
    return await pb.collection('diagnosticos').getFullList<DiagnosticoRecord>({
      sort: '-created',
    })
  },

  async create(
    data: Omit<DiagnosticoRecord, 'id' | 'created' | 'updated'>,
  ): Promise<DiagnosticoRecord> {
    return await pb.collection('diagnosticos').create<DiagnosticoRecord>(data)
  },

  async update(id: string, data: Partial<DiagnosticoRecord>): Promise<DiagnosticoRecord> {
    return await pb.collection('diagnosticos').update<DiagnosticoRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('diagnosticos').delete(id)
  },
}

export const testesService = {
  async getAll(): Promise<TesteRecord[]> {
    return await pb.collection('testes').getFullList<TesteRecord>({
      sort: '-created',
    })
  },

  async create(data: Omit<TesteRecord, 'id' | 'created' | 'updated'>): Promise<TesteRecord> {
    return await pb.collection('testes').create<TesteRecord>(data)
  },

  async update(id: string, data: Partial<TesteRecord>): Promise<TesteRecord> {
    return await pb.collection('testes').update<TesteRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('testes').delete(id)
  },
}

export const benchmarksService = {
  async getAll(): Promise<BenchmarkRecord[]> {
    return await pb.collection('benchmarks').getFullList<BenchmarkRecord>({
      sort: '-created',
    })
  },

  async create(
    data: Omit<BenchmarkRecord, 'id' | 'created' | 'updated'>,
  ): Promise<BenchmarkRecord> {
    return await pb.collection('benchmarks').create<BenchmarkRecord>(data)
  },

  async update(id: string, data: Partial<BenchmarkRecord>): Promise<BenchmarkRecord> {
    return await pb.collection('benchmarks').update<BenchmarkRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('benchmarks').delete(id)
  },
}

export const desenvGabiService = {
  async getAll(): Promise<DesenvGabiRecord[]> {
    return await pb.collection('desenv_gabi').getFullList<DesenvGabiRecord>({
      sort: '-data,-created',
    })
  },

  async create(
    data: Omit<DesenvGabiRecord, 'id' | 'created' | 'updated'>,
  ): Promise<DesenvGabiRecord> {
    return await pb.collection('desenv_gabi').create<DesenvGabiRecord>(data)
  },

  async update(id: string, data: Partial<DesenvGabiRecord>): Promise<DesenvGabiRecord> {
    return await pb.collection('desenv_gabi').update<DesenvGabiRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('desenv_gabi').delete(id)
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

    // 2. Identify unique campaigns in the batch and upsert with Angelus fields
    const batchUniqueCampaignsMap = new Map<string, ParsedMetricRow>()
    rows.forEach((r) => {
      const key = `${platform}___${r.campaignName.trim().toLowerCase()}`
      if (!batchUniqueCampaignsMap.has(key)) {
        batchUniqueCampaignsMap.set(key, r)
      }
    })

    const uniqueKeys = Array.from(batchUniqueCampaignsMap.keys())

    for (let i = 0; i < uniqueKeys.length; i++) {
      const key = uniqueKeys[i]
      const sampleRow = batchUniqueCampaignsMap.get(key)!
      const campName = sampleRow.campaignName.trim()

      if (campaignMap.has(key)) {
        const existing = campaignMap.get(key)!
        // Update campaign with latest Angelus metadata if available
        const updates: Partial<CampaignRecord> = {}
        if (sampleRow.estado && !existing.estado) updates.estado = sampleRow.estado
        if (sampleRow.conjuntoAnuncios && !existing.conjunto_anuncios)
          updates.conjunto_anuncios = sampleRow.conjuntoAnuncios
        if (sampleRow.anuncio && !existing.anuncio) updates.anuncio = sampleRow.anuncio
        if (
          sampleRow.objetivo &&
          (!existing.objective || existing.objective === 'Importado via Planilha')
        )
          updates.objective = sampleRow.objetivo
        if (sampleRow.tipoCampanha && !existing.tipo_campanha)
          updates.tipo_campanha = sampleRow.tipoCampanha
        if (sampleRow.statusCampanha && !existing.status_campanha)
          updates.status_campanha = sampleRow.statusCampanha
        if (sampleRow.observacao && !existing.observacao) updates.observacao = sampleRow.observacao

        if (Object.keys(updates).length > 0) {
          try {
            const updatedCamp = await pb
              .collection('campaigns')
              .update<CampaignRecord>(existing.id, updates)
            campaignMap.set(key, updatedCamp)
          } catch {
            /* intentionally ignored */
          }
        }
        campaignsExisting++
      } else {
        try {
          const newCamp = await pb.collection('campaigns').create<CampaignRecord>({
            name: campName,
            platform,
            status: 'ativa',
            objective: sampleRow.objetivo || (platform === 'meta' ? 'Alcance' : 'Pesquisa'),
            estado: sampleRow.estado,
            conjunto_anuncios: sampleRow.conjuntoAnuncios,
            anuncio: sampleRow.anuncio,
            tipo_campanha: sampleRow.tipoCampanha,
            status_campanha: sampleRow.statusCampanha,
            observacao: sampleRow.observacao,
            start_date: sampleRow.date ? `${sampleRow.date} 00:00:00.000Z` : undefined,
            end_date: sampleRow.dateEnd ? `${sampleRow.dateEnd} 00:00:00.000Z` : undefined,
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

    // 3. Insert daily metrics with Angelus fields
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

      // Calculate frequency if reach is available and > 0
      const calculatedFreq =
        r.reach > 0 && r.impressions > 0
          ? Math.round((r.impressions / r.reach) * 100) / 100
          : undefined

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
          visualizacoes_lp: r.visualizacoesLp ?? 0,
          conversas_iniciadas: r.conversasIniciadas ?? 0,
          interacoes: r.interacoes ?? 0,
          frequencia: calculatedFreq,
        })
        metricsInserted++
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        if (
          msg.toLowerCase().includes('unique') ||
          msg.toLowerCase().includes('já existe') ||
          msg.toLowerCase().includes('idx_daily_metrics')
        ) {
          try {
            const existingRecords = await pb
              .collection('daily_metrics')
              .getList<DailyMetricRecord>(1, 1, {
                filter: `campaign = '${camp.id}' && date >= '${r.date} 00:00:00.000Z' && date <= '${r.date} 23:59:59.999Z'`,
              })
            if (existingRecords.items.length > 0) {
              const existingId = existingRecords.items[0].id
              await pb.collection('daily_metrics').update(existingId, {
                impressions: r.impressions,
                reach: r.reach,
                clicks: r.clicks,
                cost: r.cost,
                conversions: r.conversions,
                visualizacoes_lp: r.visualizacoesLp ?? 0,
                conversas_iniciadas: r.conversasIniciadas ?? 0,
                interacoes: r.interacoes ?? 0,
                frequencia: calculatedFreq,
              })
              metricsInserted++
              continue
            }
          } catch {
            /* intentionally ignored */
          }
          metricsSkipped++
        } else {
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
