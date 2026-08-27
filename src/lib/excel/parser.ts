import type { PlatformType, ParsedMetricRow, ExcelColumnMapping, ParseResult } from '@/types'
import { normalizeHeader, HEADER_SYNONYMS, parseDateToISO, parseNumberCell } from './formatters'

// Detect platform from headers
export function detectPlatformFromHeaders(headers: string[]): {
  platform: PlatformType
  confidence: 'high' | 'medium' | 'low'
} {
  const normHeaders = headers.map(normalizeHeader)

  // Meta Ads signatures: contains "alcance" / "reach" or "reporting starts" or "nome do conjunto"
  const hasReach = normHeaders.some((h) =>
    HEADER_SYNONYMS.reach.some((syn) => h.includes(syn) || syn.includes(h)),
  )
  const hasMetaKeywords = normHeaders.some((h) =>
    ['inicio do relatorio', 'reporting starts', 'nome do anuncio', 'nome do conjunto'].some((kw) =>
      h.includes(kw),
    ),
  )

  // Google Ads signatures: "custo" / "cost" without reach, or "campaign" + "day" / "dia" without reach
  const hasGoogleKeywords = normHeaders.some((h) =>
    ['campanha', 'campaign', 'grupo de anuncios', 'ad group', 'status de veiculacao'].some((kw) =>
      h.includes(kw),
    ),
  )

  if (hasReach || hasMetaKeywords) {
    return { platform: 'meta', confidence: 'high' }
  }

  if (hasGoogleKeywords && !hasReach) {
    return { platform: 'google', confidence: 'high' }
  }

  // Fallback heuristic: if cost is present and reach is absent -> Google, otherwise Meta
  return { platform: 'meta', confidence: 'low' }
}

// Auto-match column headers to schema fields
export function autoMatchColumns(headers: string[]): ExcelColumnMapping {
  const findMatch = (synonyms: string[]) => {
    // 1. Exact match normalized
    for (const header of headers) {
      const norm = normalizeHeader(header)
      for (const syn of synonyms) {
        if (norm === normalizeHeader(syn)) return header
      }
    }
    // 2. Partial match
    for (const header of headers) {
      const norm = normalizeHeader(header)
      for (const syn of synonyms) {
        const normSyn = normalizeHeader(syn)
        if (norm.includes(normSyn) || normSyn.includes(norm)) return header
      }
    }
    return ''
  }

  return {
    dateField: findMatch(HEADER_SYNONYMS.date),
    campaignField: findMatch(HEADER_SYNONYMS.campaign),
    reachField: findMatch(HEADER_SYNONYMS.reach),
    impressionsField: findMatch(HEADER_SYNONYMS.impressions),
    clicksField: findMatch(HEADER_SYNONYMS.clicks),
    costField: findMatch(HEADER_SYNONYMS.cost),
    conversionsField: findMatch(HEADER_SYNONYMS.conversions),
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
  errors: string[]
} {
  const errors: string[] = []
  const aggregatedMap = new Map<string, ParsedMetricRow>()
  let minDate = ''
  let maxDate = ''
  let totalSpend = 0

  if (!mapping.dateField) {
    errors.push(
      'Coluna de data obrigatória não encontrada. Exporte o relatório por dia (daily) no Meta Ads / Google Ads.',
    )
    return {
      rows: [],
      uniqueCampaigns: [],
      dateRange: { min: '', max: '' },
      totalSpend: 0,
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

    const campaignName = String(rawCampVal || 'Campanha Sem Nome').trim()
    if (
      !campaignName ||
      campaignName.toLowerCase() === 'total' ||
      campaignName.toLowerCase() === 'totais'
    ) {
      // Summary total line in some exports
      return
    }

    const impressions = mapping.impressionsField
      ? Math.max(0, Math.round(parseNumberCell(row[mapping.impressionsField])))
      : 0
    const reach =
      mapping.reachField && platform === 'meta'
        ? Math.max(0, Math.round(parseNumberCell(row[mapping.reachField])))
        : 0
    const clicks = mapping.clicksField
      ? Math.max(0, Math.round(parseNumberCell(row[mapping.clicksField])))
      : 0
    const cost = mapping.costField
      ? Math.max(0, Math.round(parseNumberCell(row[mapping.costField]) * 100) / 100)
      : 0
    const conversions = mapping.conversionsField
      ? Math.max(0, Math.round(parseNumberCell(row[mapping.conversionsField])))
      : 0

    const key = `${campaignName.toLowerCase()}___${isoDate}`

    if (aggregatedMap.has(key)) {
      const existing = aggregatedMap.get(key)!
      existing.impressions += impressions
      existing.reach += reach
      existing.clicks += clicks
      existing.cost = Math.round((existing.cost + cost) * 100) / 100
      existing.conversions += conversions
    } else {
      aggregatedMap.set(key, {
        date: isoDate,
        campaignName,
        platform,
        impressions,
        reach,
        clicks,
        cost,
        conversions,
        rawRowIndex: rowNumber,
      })
    }

    // Update global min/max dates
    if (!minDate || isoDate < minDate) minDate = isoDate
    if (!maxDate || isoDate > maxDate) maxDate = isoDate
    totalSpend += cost
  })

  const rows = Array.from(aggregatedMap.values()).sort((a, b) => a.date.localeCompare(b.date))
  const uniqueCampaigns = Array.from(new Set(rows.map((r) => r.campaignName)))

  return {
    rows,
    uniqueCampaigns,
    dateRange: { min: minDate, max: maxDate },
    totalSpend: Math.round(totalSpend * 100) / 100,
    errors,
  }
}
