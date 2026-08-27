import type { PlatformType, ParsedMetricRow, ExcelColumnMapping } from '@/types'
import {
  normalizeHeader,
  HEADER_SYNONYMS,
  CALCULATED_COLUMNS_TO_IGNORE,
  parseDateToISO,
  parseNumberCell,
} from './formatters'

// Detect platform from headers and check if Angelus template structure is present
export function detectPlatformFromHeaders(headers: string[]): {
  platform: PlatformType
  confidence: 'high' | 'medium' | 'low'
  isAngelusModel: boolean
} {
  const normHeaders = headers.map(normalizeHeader)

  // Explicit Angelus signatures
  // Meta: "Objetivo da campanha", "Conjunto de anúncios", "Conversas iniciadas", "Visualizações da página de destino", "Cliques no link"
  const hasMetaAngelus = normHeaders.some((h) =>
    [
      'objetivo da campanha',
      'conjunto de anuncios',
      'conversas iniciadas',
      'cliques no link',
      'valor gasto',
    ].includes(h),
  )

  // Google: "Tipo de campanha Google Ads", "Observação / conversão", "Interações", "Conversões / leads", "Status campanha"
  const hasGoogleAngelus = normHeaders.some((h) =>
    [
      'tipo de campanha google ads',
      'observacao / conversao',
      'interacoes',
      'conversoes / leads',
      'status campanha',
    ].includes(h),
  )

  const isAngelusModel =
    hasMetaAngelus ||
    hasGoogleAngelus ||
    normHeaders.includes('estado') ||
    normHeaders.includes('visualizacoes da pagina de destino')

  if (hasMetaAngelus && !hasGoogleAngelus) {
    return { platform: 'meta', confidence: 'high', isAngelusModel: true }
  }

  if (hasGoogleAngelus) {
    return { platform: 'google', confidence: 'high', isAngelusModel: true }
  }

  // Meta Ads standard signatures
  const hasReach = normHeaders.some((h) =>
    HEADER_SYNONYMS.reach.some(
      (syn) => h === normalizeHeader(syn) || h.includes(normalizeHeader(syn)),
    ),
  )
  const hasMetaKeywords = normHeaders.some((h) =>
    [
      'inicio do relatorio',
      'reporting starts',
      'nome do anuncio',
      'nome do conjunto',
      'adset',
    ].some((kw) => h.includes(kw)),
  )

  // Google Ads standard signatures
  const hasGoogleKeywords = normHeaders.some((h) =>
    [
      'campanha',
      'campaign',
      'grupo de anuncios',
      'ad group',
      'status de veiculacao',
      'tipo de campanha',
    ].some((kw) => h.includes(kw)),
  )

  if (hasReach || hasMetaKeywords) {
    return { platform: 'meta', confidence: 'high', isAngelusModel }
  }

  if (hasGoogleKeywords && !hasReach) {
    return { platform: 'google', confidence: 'high', isAngelusModel }
  }

  // Fallback
  return { platform: 'meta', confidence: 'low', isAngelusModel }
}

// Auto-match column headers to schema fields, strictly skipping calculated/formula columns
export function autoMatchColumns(headers: string[]): ExcelColumnMapping {
  const findMatch = (synonyms: string[]) => {
    // 1. Exact match normalized
    for (const header of headers) {
      const norm = normalizeHeader(header)
      // Check if it's an explicit calculated formula column we should ignore
      if (CALCULATED_COLUMNS_TO_IGNORE.includes(norm)) {
        continue
      }
      for (const syn of synonyms) {
        if (norm === normalizeHeader(syn)) return header
      }
    }
    // 2. Partial match
    for (const header of headers) {
      const norm = normalizeHeader(header)
      if (CALCULATED_COLUMNS_TO_IGNORE.includes(norm)) {
        continue
      }
      for (const syn of synonyms) {
        const normSyn = normalizeHeader(syn)
        if (norm.includes(normSyn) || normSyn.includes(norm)) return header
      }
    }
    return ''
  }

  return {
    dateField: findMatch(HEADER_SYNONYMS.date),
    dateEndField: findMatch(HEADER_SYNONYMS.dateEnd),
    estadoField: findMatch(HEADER_SYNONYMS.estado),
    campaignField: findMatch(HEADER_SYNONYMS.campaign),
    conjuntoAnunciosField: findMatch(HEADER_SYNONYMS.conjuntoAnuncios),
    anuncioField: findMatch(HEADER_SYNONYMS.anuncio),
    objetivoField: findMatch(HEADER_SYNONYMS.objetivo),
    tipoCampanhaField: findMatch(HEADER_SYNONYMS.tipoCampanha),
    statusCampanhaField: findMatch(HEADER_SYNONYMS.statusCampanha),
    observacaoField: findMatch(HEADER_SYNONYMS.observacao),
    reachField: findMatch(HEADER_SYNONYMS.reach),
    impressionsField: findMatch(HEADER_SYNONYMS.impressions),
    clicksField: findMatch(HEADER_SYNONYMS.clicks),
    costField: findMatch(HEADER_SYNONYMS.cost),
    conversionsField: findMatch(HEADER_SYNONYMS.conversions),
    visualizacoesLpField: findMatch(HEADER_SYNONYMS.visualizacoesLp),
    conversasIniciadasField: findMatch(HEADER_SYNONYMS.conversasIniciadas),
    interacoesField: findMatch(HEADER_SYNONYMS.interacoes),
  }
}

// Parse raw 2D array / object rows from SheetJS
export function processRawRows(
  rawHeaders: string[],
  rawRows: Array<Record<string, unknown>>,
  mapping: ExcelColumnMapping,
  platform: PlatformType,
): {
  rows: ParsedMetricRow[]
  uniqueCampaigns: string[]
  dateRange: { min: string; max: string }
  totalSpend: number
  totalConversas: number
  totalVisualizacoesLp: number
  errors: string[]
} {
  const errors: string[] = []
  const aggregatedMap = new Map<string, ParsedMetricRow>()
  let minDate = ''
  let maxDate = ''
  let totalSpend = 0
  let totalConversas = 0
  let totalVisualizacoesLp = 0

  if (!mapping.dateField) {
    errors.push('Coluna de data obrigatória não encontrada (ex: Data início, Data, Dia).')
    return {
      rows: [],
      uniqueCampaigns: [],
      dateRange: { min: '', max: '' },
      totalSpend: 0,
      totalConversas: 0,
      totalVisualizacoesLp: 0,
      errors,
    }
  }

  if (!mapping.campaignField) {
    errors.push('Coluna de nome da campanha não selecionada.')
    return {
      rows: [],
      uniqueCampaigns: [],
      dateRange: { min: '', max: '' },
      totalSpend: 0,
      totalConversas: 0,
      totalVisualizacoesLp: 0,
      errors,
    }
  }

  rawRows.forEach((row, idx) => {
    const rowNumber = idx + 2 // considering header is row 1
    const rawDateVal = row[mapping.dateField]
    const rawCampVal = row[mapping.campaignField]

    if (rawDateVal === undefined || rawDateVal === null || String(rawDateVal).trim() === '') {
      // Empty row or total row summary — skip silently unless it has data
      return
    }

    const isoDate = parseDateToISO(rawDateVal)
    if (!isoDate) {
      errors.push(`Linha ${rowNumber}: formato de data inválido "${String(rawDateVal)}".`)
      return
    }

    const dateEndIso =
      mapping.dateEndField && row[mapping.dateEndField]
        ? parseDateToISO(row[mapping.dateEndField]) || undefined
        : undefined

    const campaignName = String(rawCampVal || 'Campanha Sem Nome').trim()
    if (
      !campaignName ||
      campaignName.toLowerCase() === 'total' ||
      campaignName.toLowerCase() === 'totais' ||
      campaignName.toLowerCase() === 'total / combinado'
    ) {
      // Summary total line in some exports
      return
    }

    // Optional Angelus metadata
    const estado =
      mapping.estadoField && row[mapping.estadoField]
        ? String(row[mapping.estadoField]).trim()
        : undefined

    const conjuntoAnuncios =
      mapping.conjuntoAnunciosField && row[mapping.conjuntoAnunciosField]
        ? String(row[mapping.conjuntoAnunciosField]).trim()
        : undefined

    const anuncio =
      mapping.anuncioField && row[mapping.anuncioField]
        ? String(row[mapping.anuncioField]).trim()
        : undefined

    const objetivo =
      mapping.objetivoField && row[mapping.objetivoField]
        ? String(row[mapping.objetivoField]).trim()
        : undefined

    const tipoCampanha =
      mapping.tipoCampanhaField && row[mapping.tipoCampanhaField]
        ? String(row[mapping.tipoCampanhaField]).trim()
        : undefined

    const statusCampanha =
      mapping.statusCampanhaField && row[mapping.statusCampanhaField]
        ? String(row[mapping.statusCampanhaField]).trim()
        : undefined

    const observacao =
      mapping.observacaoField && row[mapping.observacaoField]
        ? String(row[mapping.observacaoField]).trim()
        : undefined

    // Metrics
    const impressions =
      mapping.impressionsField && row[mapping.impressionsField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.impressionsField])))
        : 0

    const reach =
      mapping.reachField && platform === 'meta' && row[mapping.reachField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.reachField])))
        : 0

    const clicks =
      mapping.clicksField && row[mapping.clicksField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.clicksField])))
        : 0

    const cost =
      mapping.costField && row[mapping.costField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.costField]) * 100) / 100)
        : 0

    const conversions =
      mapping.conversionsField && row[mapping.conversionsField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.conversionsField])))
        : 0

    const visualizacoesLp =
      mapping.visualizacoesLpField && row[mapping.visualizacoesLpField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.visualizacoesLpField])))
        : 0

    const conversasIniciadas =
      mapping.conversasIniciadasField && row[mapping.conversasIniciadasField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.conversasIniciadasField])))
        : 0

    const interacoes =
      mapping.interacoesField && row[mapping.interacoesField] !== undefined
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.interacoesField])))
        : 0

    // Distinguish row by campaign name, ad, and date
    const subKey = anuncio ? `_${anuncio}` : ''
    const estadoKey = estado ? `_${estado}` : ''
    const key = `${campaignName.toLowerCase()}${subKey}${estadoKey}___${isoDate}`

    if (aggregatedMap.has(key)) {
      const existing = aggregatedMap.get(key)!
      existing.impressions += impressions
      existing.reach += reach
      existing.clicks += clicks
      existing.cost = Math.round((existing.cost + cost) * 100) / 100
      existing.conversions += conversions
      existing.visualizacoesLp = (existing.visualizacoesLp || 0) + visualizacoesLp
      existing.conversasIniciadas = (existing.conversasIniciadas || 0) + conversasIniciadas
      existing.interacoes = (existing.interacoes || 0) + interacoes
    } else {
      aggregatedMap.set(key, {
        date: isoDate,
        dateEnd: dateEndIso,
        campaignName,
        platform,
        estado,
        conjuntoAnuncios,
        anuncio,
        objetivo,
        tipoCampanha,
        statusCampanha,
        observacao,
        impressions,
        reach,
        clicks,
        cost,
        conversions,
        visualizacoesLp,
        conversasIniciadas,
        interacoes,
        rawRowIndex: rowNumber,
      })
    }

    // Update global min/max dates
    if (!minDate || isoDate < minDate) minDate = isoDate
    if (!maxDate || isoDate > maxDate) maxDate = isoDate
    totalSpend += cost
    totalConversas += conversasIniciadas
    totalVisualizacoesLp += visualizacoesLp
  })

  const rows = Array.from(aggregatedMap.values()).sort((a, b) => a.date.localeCompare(b.date))
  const uniqueCampaigns = Array.from(new Set(rows.map((r) => r.campaignName)))

  return {
    rows,
    uniqueCampaigns,
    dateRange: { min: minDate, max: maxDate },
    totalSpend: Math.round(totalSpend * 100) / 100,
    totalConversas,
    totalVisualizacoesLp,
    errors,
  }
}
