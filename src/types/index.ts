export type PlatformType = 'meta' | 'google'
export type CampaignStatus = 'ativa' | 'pausada' | 'encerrada'
export type ImportStatus = 'processando' | 'concluido' | 'erro'

export interface UserRecord {
  id: string
  email: string
  name?: string
  avatar?: string
  created: string
  updated: string
}

export interface CampaignRecord {
  id: string
  name: string
  platform: PlatformType
  status: CampaignStatus
  objective?: string
  estado?: string
  conjunto_anuncios?: string
  anuncio?: string
  tipo_campanha?: string
  status_campanha?: string
  observacao?: string
  start_date?: string
  end_date?: string
  created: string
  updated: string
}

export interface DailyMetricRecord {
  id: string
  campaign: string
  date: string
  platform: PlatformType
  impressions: number
  reach: number
  clicks: number
  cost: number
  conversions: number
  visualizacoes_lp?: number
  conversas_iniciadas?: number
  interacoes?: number
  frequencia?: number
  created: string
  updated: string
  expand?: {
    campaign?: CampaignRecord
  }
}

export interface MetaRecord {
  id: string
  plataforma: PlatformType
  objetivo_tipo: string
  metrica_principal: string
  meta_valor: number
  unidade: string
  observacao?: string
  created: string
  updated: string
}

export interface ImportRecord {
  id: string
  filename: string
  platform: PlatformType
  rows_imported: number
  rows_skipped: number
  status: ImportStatus
  created: string
  updated: string
}

export interface DateRangeOption {
  value: 7 | 30 | 90
  label: string
}

export interface ParsedMetricRow {
  date: string // YYYY-MM-DD
  dateEnd?: string // YYYY-MM-DD (Data fim opcional)
  campaignName: string
  platform: PlatformType
  estado?: string
  conjuntoAnuncios?: string
  anuncio?: string
  objetivo?: string
  tipoCampanha?: string
  statusCampanha?: string
  observacao?: string
  impressions: number
  reach: number
  clicks: number
  cost: number
  conversions: number
  visualizacoesLp?: number
  conversasIniciadas?: number
  interacoes?: number
  rawRowIndex: number
}

export interface ExcelColumnMapping {
  dateField: string
  dateEndField?: string
  estadoField?: string
  campaignField: string
  conjuntoAnunciosField?: string
  anuncioField?: string
  objetivoField?: string
  tipoCampanhaField?: string
  statusCampanhaField?: string
  observacaoField?: string
  reachField: string
  impressionsField: string
  clicksField: string
  costField: string
  conversionsField: string
  visualizacoesLpField?: string
  conversasIniciadasField?: string
  interacoesField?: string
}

export interface ParseResult {
  platform: PlatformType
  detectedPlatform: PlatformType
  confidence: 'high' | 'medium' | 'low'
  isAngelusModel: boolean
  sheetName?: string
  rows: ParsedMetricRow[]
  rawHeaders: string[]
  rawRows: Array<Record<string, unknown>>
  mapping: ExcelColumnMapping
  uniqueCampaigns: string[]
  dateRange: { min: string; max: string }
  totalSpend: number
  totalConversas: number
  totalVisualizacoesLp: number
  errors: string[]
}
