// Helper to normalize header text (lowercase, remove accents, trim, normalize spaces)
export function normalizeHeader(text: string): string {
  if (!text) return ''
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .trim()
}

// Columns that are formulas / calculated in the Angelus spreadsheet and must be explicitly ignored on import:
// Meta Ads: Frequência | CTR link | CPC link | CPM | CPL | Custo por conversa | Taxa clique→LP | Status por objetivo
// Google Ads: CTR | CPC médio | CPM | Custo por conversão | Taxa de interação | Taxa de conversão | Status por tipo
export const CALCULATED_COLUMNS_TO_IGNORE = [
  'frequencia',
  'ctr link',
  'cpc link',
  'cpm',
  'cpl',
  'custo por conversa',
  'taxa clique->lp',
  'taxa clique→lp',
  'taxa clique lp',
  'status por objetivo',
  'ctr',
  'cpc medio',
  'cpc',
  'custo por conversao',
  'taxa de interacao',
  'taxa de conversao',
  'status por tipo',
]

// Synonym dictionary for exact and flexible Meta & Google column detection
export const HEADER_SYNONYMS = {
  date: [
    'data inicio',
    'data de inicio',
    'data início',
    'dia',
    'data',
    'date',
    'day',
    'inicio do relatorio',
    'reporting starts',
    'start date',
    'data do relatorio',
  ],
  dateEnd: [
    'data fim',
    'data de termino',
    'data término',
    'end date',
    'data final',
    'reporting ends',
  ],
  estado: ['estado', 'uf', 'state', 'regiao'],
  campaign: ['campanha', 'nome da campanha', 'campaign', 'campaign name', 'campaign label'],
  conjuntoAnuncios: [
    'conjunto de anuncios',
    'conjunto de anúncios',
    'nome do conjunto de anuncios',
    'nome do conjunto',
    'adset',
    'ad set',
    'ad set name',
  ],
  anuncio: ['anuncio', 'anúncio', 'nome do anuncio', 'ad', 'ad name', 'creative'],
  objetivo: ['objetivo da campanha', 'objetivo', 'objective', 'campaign objective'],
  tipoCampanha: [
    'tipo de campanha google ads',
    'tipo de campanha',
    'campaign type',
    'advertising channel type',
  ],
  statusCampanha: ['status campanha', 'status da campanha', 'campaign status', 'status'],
  observacao: [
    'observacao / conversao',
    'observação / conversão',
    'observacao',
    'observação',
    'observacoes',
    'nota',
    'notes',
  ],
  reach: [
    'alcance',
    'reach',
    'usuarios unicos',
    'unique users',
    'alcance estimado',
    'pessoas alcancadas',
  ],
  impressions: [
    'impressoes',
    'impressões',
    'impressions',
    'impr.',
    'impr',
    'visualizacoes',
    'views',
  ],
  clicks: [
    'cliques no link',
    'cliques',
    'clicks',
    'link clicks',
    'cliques (todos)',
    'clicks (all)',
    'cliques validos',
  ],
  cost: [
    'valor gasto',
    'custo',
    'valor usado',
    'cost',
    'amount spent',
    'spend',
    'investimento',
    'total gasto',
    'gasto',
  ],
  conversions: [
    'conversoes / leads',
    'conversões / leads',
    'conversoes',
    'conversões',
    'leads',
    'cadastros',
    'conversions',
    'resultados',
    'results',
    'compras',
    'purchases',
    'acoes',
  ],
  visualizacoesLp: [
    'visualizacoes da pagina de destino',
    'visualizações da página de destino',
    'visualizacoes de pagina de destino',
    'visualizacoes lp',
    'landing page views',
    'lpv',
    'page views',
  ],
  conversasIniciadas: [
    'conversas iniciadas',
    'conversas no whatsapp',
    'conversas',
    'messaging conversations started',
    'whatsapp conversations',
  ],
  interacoes: ['interacoes', 'interações', 'interactions', 'interaction count'],
}

// Format numbers in pt-BR
export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0)
}

export function formatCompactNumber(value: number): string {
  if (!value || isNaN(value)) return '0'
  if (value >= 1_000_000) {
    return (value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi'
  }
  if (value >= 1_000) {
    return (value / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil'
  }
  return value.toLocaleString('pt-BR')
}

export function formatNumberBR(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value || 0)
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '-'
  try {
    const parts = dateStr.slice(0, 10).split('-')
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`
    }
    const d = new Date(dateStr)
    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
  } catch {
    return dateStr
  }
}

export function formatDateShortBR(dateStr: string): string {
  if (!dateStr) return '-'
  try {
    const parts = dateStr.slice(0, 10).split('-')
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10)
      const monthIdx = parseInt(parts[1], 10) - 1
      const months = [
        'jan',
        'fev',
        'mar',
        'abr',
        'mai',
        'jun',
        'jul',
        'ago',
        'set',
        'out',
        'nov',
        'dez',
      ]
      return `${day} de ${months[monthIdx] || ''}`
    }
    return dateStr
  } catch {
    return dateStr
  }
}

// Convert diverse date representations into standard YYYY-MM-DD
export function parseDateToISO(val: unknown): string | null {
  if (!val) return null

  // 1. If it's an Excel serial date number (e.g. 45612)
  if (typeof val === 'number') {
    const utcDays = Math.floor(val - 25569)
    const utcValue = utcDays * 86400
    const dateInfo = new Date(utcValue * 1000)
    const y = dateInfo.getUTCFullYear()
    const m = String(dateInfo.getUTCMonth() + 1).padStart(2, '0')
    const d = String(dateInfo.getUTCDate()).padStart(2, '0')
    if (y >= 2000 && y <= 2100) {
      return `${y}-${m}-${d}`
    }
  }

  // 2. If it's a JS Date object
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear()
    const m = String(val.getMonth() + 1).padStart(2, '0')
    const d = String(val.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const str = String(val).trim()

  // 3. Match YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (isoMatch) {
    const y = isoMatch[1]
    const m = isoMatch[2].padStart(2, '0')
    const d = isoMatch[3].padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  // 4. Match DD/MM/YYYY or DD-MM-YYYY (Brazilian format)
  const brMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
  if (brMatch) {
    const d = brMatch[1].padStart(2, '0')
    const m = brMatch[2].padStart(2, '0')
    const y = brMatch[3]
    return `${y}-${m}-${d}`
  }

  // 5. Try native Date parse
  const parsed = new Date(str)
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear()
    const m = String(parsed.getMonth() + 1).padStart(2, '0')
    const d = String(parsed.getDate()).padStart(2, '0')
    if (y >= 2000 && y <= 2100) {
      return `${y}-${m}-${d}`
    }
  }

  return null
}

// Convert monetary / numeric cell string or number to clean float
export function parseNumberCell(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : val
  }

  let str = String(val).trim()
  // Remove currency prefix / suffixes (R$, $, BRL, etc.)
  str = str.replace(/^[^\d,-]+/, '').replace(/[^\d,.-]+$/, '')

  if (str.includes(',') && str.includes('.')) {
    if (str.indexOf('.') < str.indexOf(',')) {
      str = str.replace(/\./g, '').replace(',', '.')
    } else {
      str = str.replace(/,/g, '')
    }
  } else if (str.includes(',')) {
    str = str.replace(',', '.')
  }

  const num = parseFloat(str)
  return isNaN(num) ? 0 : num
}
