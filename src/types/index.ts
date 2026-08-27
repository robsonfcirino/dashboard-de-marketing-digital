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
  created: string
  updated: string
  expand?: {
    campaign?: CampaignRecord
  }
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
  campaignName: string
  platform: PlatformType
  impressions: number
  reach: number
  clicks: number
  cost: number
  conversions: number
  rawRowIndex: number
}

export interface ExcelColumnMapping {
  dateField: string
  campaignField: string
  reachField: string
  impressionsField: string
  clicksField: string
  costField: string
  conversionsField: string
}

export interface ParseResult {
  platform: PlatformType
  detectedPlatform: PlatformType
  confidence: 'high' | 'medium' | 'low'
  rows: ParsedMetricRow[]
  rawHeaders: string[]
  rawRows: Array<Record<string, unknown>>
  mapping: ExcelColumnMapping
  uniqueCampaigns: string[]
  dateRange: { min: string; max: string }
  totalSpend: number
  errors: string[]
}
