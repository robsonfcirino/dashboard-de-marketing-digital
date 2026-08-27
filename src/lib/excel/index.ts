/* Lightweight and robust XLSX / XLS parser using SheetJS via standalone script / module */
import type { PlatformType, ParseResult } from '@/types'
import { autoMatchColumns, detectPlatformFromHeaders, processRawRows } from './parser'

declare global {
  interface Window {
    XLSX?: {
      read: (
        data: unknown,
        opts: { type: string; cellDates?: boolean },
      ) => {
        SheetNames: string[]
        Sheets: Record<string, unknown>
      }
      utils: {
        sheet_to_json: (
          worksheet: unknown,
          opts?: { header?: number | string[]; raw?: boolean; defval?: unknown; range?: number },
        ) => unknown[]
      }
    }
  }
}

// Dynamically load SheetJS from CDN if not already available
async function ensureXLSXLoaded(): Promise<void> {
  if (window.XLSX) return

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById('sheetjs-script')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve())
      existingScript.addEventListener('error', () => reject(new Error('Falha ao carregar SheetJS')))
      return
    }

    const script = document.createElement('script')
    script.id = 'sheetjs-script'
    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('Não foi possível carregar a biblioteca de leitura Excel.'))
    document.head.appendChild(script)
  })
}

export async function parseExcelFile(
  file: File,
  forcedPlatform?: PlatformType | 'auto',
): Promise<ParseResult> {
  await ensureXLSXLoaded()

  if (!window.XLSX) {
    throw new Error('Biblioteca XLSX indisponível no navegador.')
  }

  const arrayBuffer = await file.arrayBuffer()
  const workbook = window.XLSX.read(arrayBuffer, { type: 'array', cellDates: true })

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('O arquivo Excel está vazio ou corrompido.')
  }

  // Pick the best sheet:
  // 1. If forcedPlatform is 'meta', prefer sheet with 'META' in name
  // 2. If forcedPlatform is 'google', prefer sheet with 'GOOGLE' in name
  // 3. Otherwise, pick sheet with 'META_ADS', 'GOOGLE_ADS' or first sheet that isn't 'LEIA-ME' / 'CONFIG' / 'METAS_OBJETIVOS'
  let targetSheetName = workbook.SheetNames[0]
  const sheetNames = workbook.SheetNames

  const metaSheet = sheetNames.find(
    (n) => n.toUpperCase().includes('META_ADS') || n.toUpperCase() === 'META',
  )
  const googleSheet = sheetNames.find(
    (n) => n.toUpperCase().includes('GOOGLE_ADS') || n.toUpperCase() === 'GOOGLE',
  )

  if (forcedPlatform === 'meta' && metaSheet) {
    targetSheetName = metaSheet
  } else if (forcedPlatform === 'google' && googleSheet) {
    targetSheetName = googleSheet
  } else if (metaSheet) {
    targetSheetName = metaSheet
  } else if (googleSheet) {
    targetSheetName = googleSheet
  } else {
    // Find first non-informational sheet
    const validDataSheet = sheetNames.find(
      (n) =>
        !n.toUpperCase().includes('LEIA') &&
        !n.toUpperCase().includes('CONFIG') &&
        !n.toUpperCase().includes('METAS_OBJETIVOS'),
    )
    if (validDataSheet) targetSheetName = validDataSheet
  }

  const worksheet = workbook.Sheets[targetSheetName]

  // Some Excel templates (like Angelus) have title banner on row 1, and real column headers on row 2.
  // We try standard sheet_to_json, and if headers look like title sentences (e.g. "Base de dados — Meta Ads"),
  // we check row 2.
  let rawRows = window.XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as Array<
    Record<string, unknown>
  >

  if (!rawRows || rawRows.length === 0) {
    throw new Error(`Nenhuma linha de dados encontrada na aba "${targetSheetName}".`)
  }

  let rawHeaders = Object.keys(rawRows[0] || {})

  // Check if header is actually a single-cell title (Angelus pattern: "Base de dados — Meta Ads" or "column_2")
  const hasGenericBanner = rawHeaders.some(
    (h) =>
      h.toLowerCase().includes('base de dados') ||
      h.toLowerCase().includes('planilha de performance') ||
      h.startsWith('column_'),
  )

  if (hasGenericBanner) {
    // Re-parse skipping header row (range: 1)
    const rowsWithOffset = window.XLSX.utils.sheet_to_json(worksheet, {
      defval: '',
      range: 1,
    }) as Array<Record<string, unknown>>

    if (rowsWithOffset && rowsWithOffset.length > 0) {
      const candidateHeaders = Object.keys(rowsWithOffset[0] || {})
      const isValidRealHeader = candidateHeaders.some((h) =>
        ['data inicio', 'data início', 'campanha', 'estado', 'custo', 'valor gasto'].some((kw) =>
          h.toLowerCase().includes(kw),
        ),
      )
      if (isValidRealHeader) {
        rawRows = rowsWithOffset
        rawHeaders = candidateHeaders
      }
    }
  }

  // Detect platform
  const detection = detectPlatformFromHeaders(rawHeaders)
  const finalPlatform: PlatformType =
    forcedPlatform && forcedPlatform !== 'auto' ? forcedPlatform : detection.platform

  // Auto match column mapping
  const mapping = autoMatchColumns(rawHeaders)

  // Process and aggregate rows
  const processed = processRawRows(rawHeaders, rawRows, mapping, finalPlatform)

  return {
    platform: finalPlatform,
    detectedPlatform: detection.platform,
    confidence: detection.confidence,
    isAngelusModel: detection.isAngelusModel,
    sheetName: targetSheetName,
    rows: processed.rows,
    rawHeaders,
    rawRows,
    mapping,
    uniqueCampaigns: processed.uniqueCampaigns,
    dateRange: processed.dateRange,
    totalSpend: processed.totalSpend,
    totalConversas: processed.totalConversas,
    totalVisualizacoesLp: processed.totalVisualizacoesLp,
    errors: processed.errors,
  }
}
