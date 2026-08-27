/* Lightweight and robust XLSX / XLS parser using SheetJS via standalone script / module */
import type { PlatformType, ParseResult, ExcelColumnMapping } from '@/types'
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
          opts?: { header?: number | string[]; raw?: boolean; defval?: unknown },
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

  // Read the first worksheet
  const firstSheetName = workbook.SheetNames[0]
  const worksheet = workbook.Sheets[firstSheetName]

  // Extract raw rows as objects with header keys
  const rawRows = window.XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as Array<
    Record<string, unknown>
  >

  if (!rawRows || rawRows.length === 0) {
    throw new Error('Nenhuma linha de dados encontrada na primeira aba da planilha.')
  }

  // Get raw headers
  const rawHeaders = Object.keys(rawRows[0] || {})

  if (rawHeaders.length === 0) {
    throw new Error('Não foi possível identificar o cabeçalho das colunas.')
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
    rows: processed.rows,
    rawHeaders,
    rawRows,
    mapping,
    uniqueCampaigns: processed.uniqueCampaigns,
    dateRange: processed.dateRange,
    totalSpend: processed.totalSpend,
    errors: processed.errors,
  }
}
