import * as XLSX from 'xlsx'
import type { PlatformType, ParseResult, ParsedMetricRow } from '@/types'
import { detectPlatformFromHeaders, autoMatchColumns, processRawRows } from './parser'

export * from './parser'
export * from './formatters'
export type { ParseResult } from '@/types'

export async function parseExcelFile(file: File, forcedSheetName?: string): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true })

        // Find relevant sheet
        let targetSheetName = forcedSheetName || ''
        if (!targetSheetName) {
          // Priority to META_ADS or GOOGLE_ADS
          const metaSheet = workbook.SheetNames.find(
            (s) => s.toUpperCase().includes('META_ADS') || s.toUpperCase().includes('META'),
          )
          const googleSheet = workbook.SheetNames.find(
            (s) => s.toUpperCase().includes('GOOGLE_ADS') || s.toUpperCase().includes('GOOGLE'),
          )
          targetSheetName = metaSheet || googleSheet || workbook.SheetNames[0]
        }

        const sheet = workbook.Sheets[targetSheetName]
        if (!sheet) {
          throw new Error(`Aba "${targetSheetName}" não encontrada no arquivo.`)
        }

        // Convert sheet to 2D array
        const rawJson2D = XLSX.utils.sheet_to_json<Array<unknown>>(sheet, {
          header: 1,
          defval: '',
        })

        if (!rawJson2D || rawJson2D.length === 0) {
          throw new Error('A planilha selecionada está vazia.')
        }

        // Locate header row (in Angelus sheets, line 1 is title/desc, line 2 has column names like ID, Data início, Estado...)
        let headerRowIndex = 0
        for (let i = 0; i < Math.min(6, rawJson2D.length); i++) {
          const rowValues = (rawJson2D[i] as unknown[]).map((v) => String(v || '').trim())
          const hasCampaign = rowValues.some(
            (v) =>
              v.toLowerCase().includes('campanha') ||
              v.toLowerCase().includes('campaign') ||
              v.toLowerCase().includes('objetivo da campanha') ||
              v.toLowerCase().includes('data início') ||
              v.toLowerCase().includes('data inicio'),
          )
          if (hasCampaign) {
            headerRowIndex = i
            break
          }
        }

        const headerRow = (rawJson2D[headerRowIndex] as unknown[]).map((v) =>
          String(v || '').trim(),
        )
        const headers = headerRow.filter((h) => h.length > 0)

        // Convert rows to JSON objects using headers
        const dataRows = rawJson2D.slice(headerRowIndex + 1)
        const rawObjects: Array<Record<string, unknown>> = []

        dataRows.forEach((row) => {
          const obj: Record<string, unknown> = {}
          let hasSomeVal = false
          headerRow.forEach((h, colIdx) => {
            if (h) {
              const cellVal = (row as unknown[])[colIdx]
              if (cellVal !== undefined && cellVal !== null && cellVal !== '') {
                hasSomeVal = true
              }
              obj[h] = cellVal
            }
          })
          if (hasSomeVal) {
            rawObjects.push(obj)
          }
        })

        const detection = detectPlatformFromHeaders(headers)
        const mapping = autoMatchColumns(headers)
        const processed = processRawRows(headers, rawObjects, mapping, detection.platform)

        resolve({
          platform: detection.platform,
          detectedPlatform: detection.platform,
          confidence: detection.confidence,
          isAngelusModel: detection.isAngelusModel,
          sheetName: targetSheetName,
          rows: processed.rows,
          rawHeaders: headers,
          rawRows: rawObjects,
          mapping,
          uniqueCampaigns: processed.uniqueCampaigns,
          dateRange: processed.dateRange,
          totalSpend: processed.totalSpend,
          totalConversas: processed.totalConversas,
          totalVisualizacoesLp: processed.totalVisualizacoesLp,
          errors: processed.errors,
        })
      } catch (err) {
        reject(err)
      }
    }

    reader.onerror = () => reject(new Error('Erro ao ler arquivo.'))
    reader.readAsArrayBuffer(file)
  })
}
