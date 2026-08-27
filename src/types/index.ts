export type PlatformType = 'meta' | 'google'
export type CampaignStatus = 'ativa' | 'pausada' | 'encerrada'
export type ImportStatus = 'processando' | 'concluido' | 'erro'

// Config options from spreadsheet CONFIG tab
export const CONFIG_ESTADOS = ['PR', 'SC', 'RS'] as const
export const CONFIG_CANAIS = ['Meta Ads', 'Google Ads'] as const
export const CONFIG_FUNIS = ['Topo', 'Meio', 'Fundo'] as const
export const CONFIG_STATUS = ['Dentro da meta', 'Atenção', 'Abaixo da meta'] as const
export const CONFIG_PRIORIDADES = ['Alta', 'Média', 'Baixa'] as const
export const CONFIG_TIPOS_TESTE = [
  'Criativo',
  'Público',
  'Oferta',
  'Landing page',
  'Formulário',
  'Comercial',
  'Outro',
] as const
export const CONFIG_RESPONSAVEIS = ['Você', 'Gabi', 'Ambas'] as const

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

// Operational Collections Records
export interface AnaliseSemanalRecord {
  id: string
  data_analise: string
  periodo_analisado?: string
  responsavel?: string
  estado?: string
  canal?: string
  tipo_objetivo?: string
  problema_resultado?: string
  diagnostico?: string
  hipotese?: string
  evidencia?: string
  acao_recomendada?: string
  metrica_sucesso?: string
  data_revisao?: string
  resultado_apos_acao?: string
  created: string
  updated: string
}

export interface DiagnosticoRecord {
  id: string
  sintoma: string
  pergunta_investigacao?: string
  possiveis_causas?: string
  dados_verificar?: string
  diagnostico_observado?: string
  hipotese?: string
  acao?: string
  aprendizado?: string
  created: string
  updated: string
}

export interface TesteRecord {
  id: string
  id_teste?: string
  data_criacao?: string
  responsavel?: string
  tipo?: string
  estado?: string
  canal?: string
  hipotese?: string
  variavel_alterada?: string
  metrica_primaria?: string
  baseline?: string
  meta?: string
  data_inicio?: string
  data_fim?: string
  resultado?: string
  conclusao?: string
  proximo_passo?: string
  status?: string
  created: string
  updated: string
}

export interface BenchmarkRecord {
  id: string
  periodo?: string
  estado?: string
  canal?: string
  tipo_objetivo?: string
  investimento?: number
  impressoes?: number
  cliques?: number
  leads_conversoes?: number
  conversas?: number
  custo_principal?: number
  observacoes?: string
  created: string
  updated: string
}

export interface DesenvGabiRecord {
  id: string
  data?: string
  periodo?: string
  estado?: string
  canal?: string
  tipo_objetivo?: string
  o_que_aconteceu?: string
  por_que_aconteceu?: string
  dados_sustentam?: string
  outras_explicacoes?: string
  acao_recomendada?: string
  revisao?: string
  aprendizado?: string
  created: string
  updated: string
}

export interface DateRangeOption {
  value: 7 | 30 | 90
  label: string
}

export interface ParsedMetricRow {
  date: string // YYYY-MM-DD
  dateEnd?: string // YYYY-MM-DD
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
