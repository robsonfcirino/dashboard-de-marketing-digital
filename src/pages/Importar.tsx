import { useState, useRef, type DragEvent, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Sparkles,
  RefreshCw,
  Layers,
  Calendar,
  DollarSign,
  Users,
  Check,
  ChevronDown,
  Info,
  HelpCircle,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  Globe,
  Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import type { PlatformType, ParseResult, ExcelColumnMapping } from '@/types'
import { parseExcelFile } from '@/lib/excel'
import { processRawRows } from '@/lib/excel/parser'
import { formatCurrencyBRL, formatNumberBR, formatDateBR } from '@/lib/excel/formatters'
import { importsService, type ImportExecutionResult } from '@/services/marketing'

export default function Importar() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Wizard Step (1, 2, 3)
  const [step, setStep] = useState<1 | 2 | 3>(1)

  // File state
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  // Platform selection state
  const [platformMode, setPlatformMode] = useState<PlatformType | 'auto'>('auto')

  // Parse result state
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [customMapping, setCustomMapping] = useState<ExcelColumnMapping | null>(null)

  // Import Execution state
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [importPhaseText, setImportPhaseText] = useState('')
  const [importResult, setImportResult] = useState<ImportExecutionResult | null>(null)

  const handleFile = async (selectedFile: File) => {
    setFileError(null)

    // Validate extension
    if (!selectedFile.name.endsWith('.xlsx') && !selectedFile.name.endsWith('.xls')) {
      setFileError('Formato inválido. Apenas planilhas Excel (.xlsx) são aceitas.')
      return
    }

    // Validate size (max 15MB)
    if (selectedFile.size > 15 * 1024 * 1024) {
      setFileError('O arquivo excede o limite máximo permitido de 15MB.')
      return
    }

    setFile(selectedFile)
    setIsParsing(true)

    try {
      const result = await parseExcelFile(selectedFile, platformMode)
      setParseResult(result)
      setCustomMapping(result.mapping)

      if (result.errors.length > 0 && result.rows.length === 0) {
        setFileError(result.errors.join('\n'))
      } else {
        const msgModel = result.isAngelusModel ? ' (Modelo Angelus detectado automaticamente)' : ''
        toast.success(
          `Planilha processada com sucesso: ${result.rows.length} registros diários${msgModel}.`,
        )
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao ler planilha Excel.'
      setFileError(msg)
    } finally {
      setIsParsing(false)
    }
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0])
    }
  }

  const handleMappingChange = (field: keyof ExcelColumnMapping, value: string) => {
    if (!parseResult || !customMapping) return
    const updated = { ...customMapping, [field]: value === '__NONE__' ? '' : value }
    setCustomMapping(updated)

    // Re-process rows with new mapping
    const reprocessed = processRawRows(
      parseResult.rawHeaders,
      parseResult.rawRows,
      updated,
      parseResult.platform,
    )

    setParseResult({
      ...parseResult,
      mapping: updated,
      rows: reprocessed.rows,
      uniqueCampaigns: reprocessed.uniqueCampaigns,
      dateRange: reprocessed.dateRange,
      totalSpend: reprocessed.totalSpend,
      totalConversas: reprocessed.totalConversas,
      totalVisualizacoesLp: reprocessed.totalVisualizacoesLp,
      errors: reprocessed.errors,
    })
  }

  const handlePlatformChange = (p: PlatformType) => {
    if (!parseResult || !customMapping) return
    const reprocessed = processRawRows(
      parseResult.rawHeaders,
      parseResult.rawRows,
      customMapping,
      p,
    )
    setParseResult({
      ...parseResult,
      platform: p,
      rows: reprocessed.rows,
      uniqueCampaigns: reprocessed.uniqueCampaigns,
      dateRange: reprocessed.dateRange,
      totalSpend: reprocessed.totalSpend,
      totalConversas: reprocessed.totalConversas,
      totalVisualizacoesLp: reprocessed.totalVisualizacoesLp,
      errors: reprocessed.errors,
    })
  }

  const handleStartImport = async () => {
    if (!parseResult || !file) return
    setIsImporting(true)
    setImportProgress(10)
    setImportPhaseText('Iniciando importação…')

    try {
      const res = await importsService.executeImport(
        file.name,
        parseResult.platform,
        parseResult.rows,
        (phase, percent) => {
          setImportPhaseText(phase)
          setImportProgress(percent)
        },
      )

      setImportResult(res)
      toast.success(`Importação concluída! ${res.metricsInserted} métricas inseridas.`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao persistir dados.'
      toast.error(`Falha na importação: ${msg}`)
    } finally {
      setIsImporting(false)
    }
  }

  const resetWizard = () => {
    setStep(1)
    setFile(null)
    setParseResult(null)
    setCustomMapping(null)
    setFileError(null)
    setImportResult(null)
    setImportProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Wizard Step Indicator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mx-auto max-w-2xl">
          <div className="relative flex items-center justify-between">
            {/* Connecting line */}
            <div className="absolute left-6 right-6 top-1/2 h-0.5 -translate-y-1/2 bg-slate-200">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-300"
                style={{
                  width: step === 1 ? '0%' : step === 2 ? '50%' : '100%',
                }}
              />
            </div>

            {/* Step 1 */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  step > 1
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : step === 1
                      ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-50'
                      : 'border-2 border-slate-300 bg-white text-slate-400'
                }`}
              >
                {step > 1 ? <Check className="h-5 w-5 stroke-[2.5]" /> : '1'}
              </div>
              <span
                className={`text-xs font-medium ${step >= 1 ? 'text-slate-900' : 'text-slate-400'}`}
              >
                1. Selecionar Arquivo
              </span>
            </div>

            {/* Step 2 */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  step > 2
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : step === 2
                      ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-50'
                      : 'border-2 border-slate-300 bg-white text-slate-400'
                }`}
              >
                {step > 2 ? <Check className="h-5 w-5 stroke-[2.5]" /> : '2'}
              </div>
              <span
                className={`text-xs font-medium ${step >= 2 ? 'text-slate-900' : 'text-slate-400'}`}
              >
                2. Revisar Dados
              </span>
            </div>

            {/* Step 3 */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  importResult
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : step === 3
                      ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-50'
                      : 'border-2 border-slate-300 bg-white text-slate-400'
                }`}
              >
                {importResult ? <Check className="h-5 w-5 stroke-[2.5]" /> : '3'}
              </div>
              <span
                className={`text-xs font-medium ${step === 3 ? 'text-slate-900' : 'text-slate-400'}`}
              >
                3. Confirmar & Importar
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 1: Select File & Platform */}
      {step === 1 && (
        <div className="space-y-6">
          {/* Platform Choice Cards */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Plataforma de Origem
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Auto detect */}
              <button
                type="button"
                onClick={() => setPlatformMode('auto')}
                className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
                  platformMode === 'auto'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-600/20 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    platformMode === 'auto'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Detecção Automática</p>
                  <p className="text-xs text-slate-500">Reconhece Meta, Google e Modelo Angelus</p>
                </div>
              </button>

              {/* Meta Ads */}
              <button
                type="button"
                onClick={() => setPlatformMode('meta')}
                className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
                  platformMode === 'meta'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-600/20 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    platformMode === 'meta'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Meta Ads</p>
                  <p className="text-xs text-slate-500">Facebook & Instagram (Aba META_ADS)</p>
                </div>
              </button>

              {/* Google Ads */}
              <button
                type="button"
                onClick={() => setPlatformMode('google')}
                className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
                  platformMode === 'google'
                    ? 'border-amber-500 bg-amber-50/70 text-amber-950 ring-2 ring-amber-500/20 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    platformMode === 'google'
                      ? 'bg-[#F59E0B] text-white'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Google Ads</p>
                  <p className="text-xs text-slate-500">Search, PMax, Display (Aba GOOGLE_ADS)</p>
                </div>
              </button>
            </div>
          </div>

          {/* Large Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-indigo-600 bg-indigo-50/50 scale-[1.005]'
                : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50/60 shadow-sm'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFileInputChange}
            />

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-4 group-hover:scale-110 transition-transform">
              <Upload className="h-8 w-8" />
            </div>

            <h3 className="text-base font-semibold text-slate-900 mb-1">
              Arraste o arquivo .xlsx aqui ou clique para selecionar
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              Compatível com o modelo <strong>Angelus de Performance de Mídia</strong> e exportações
              oficiais de Meta & Google Ads.
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-lg border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              Escolher arquivo do computador
            </Button>
          </div>

          {/* Inline File Errors */}
          {fileError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">Atenção ao importar o arquivo:</p>
                <p className="text-xs text-red-600 whitespace-pre-line">{fileError}</p>
              </div>
            </div>
          )}

          {/* Parsing Loading State */}
          {isParsing && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-6 flex items-center justify-center gap-3 text-indigo-900">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
              <span className="text-sm font-medium">
                Lendo e estruturando dados da planilha Excel…
              </span>
            </div>
          )}

          {/* Parsed File Card Confirmation */}
          {parseResult && file && !isParsing && (
            <Card className="border-indigo-200 bg-indigo-50/30">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <h4 className="font-semibold text-slate-900">{file.name}</h4>
                        <Badge
                          className={
                            parseResult.platform === 'meta'
                              ? 'bg-blue-600 text-white'
                              : 'bg-amber-600 text-white'
                          }
                        >
                          {parseResult.platform === 'meta' ? 'Meta Ads' : 'Google Ads'}
                        </Badge>
                        {parseResult.isAngelusModel && (
                          <Badge className="bg-emerald-600 text-white flex items-center gap-1 shadow-sm">
                            <Award className="h-3 w-3" />
                            Modelo Angelus detectado
                          </Badge>
                        )}
                        {parseResult.sheetName && (
                          <Badge variant="outline" className="text-slate-600 text-[10px]">
                            Aba: {parseResult.sheetName}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {(file.size / 1024).toFixed(1)} KB • {parseResult.rows.length} registros
                        diários • {parseResult.uniqueCampaigns.length} campanhas identificadas
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={() => setStep(2)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-600/30"
                  >
                    Continuar para Revisão
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* STEP 2: Review Data & Mapping */}
      {step === 2 && parseResult && customMapping && (
        <div className="space-y-6">
          {/* Angelus Banner Info */}
          {parseResult.isAngelusModel && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 flex items-center justify-between gap-3 text-emerald-900 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                    Modelo de Performance Angelus Detectado
                  </h4>
                  <p className="text-xs text-emerald-800">
                    Colunas de Estado, Objetivo, Conjunto, Anúncio, Conversas e Visualizações LP
                    foram mapeadas automaticamente. Colunas de fórmulas foram ignoradas.
                  </p>
                </div>
              </div>
              <Badge className="bg-emerald-600 text-white shrink-0">100% Compatível</Badge>
            </div>
          )}

          {/* Quick Stats Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Layers className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">Linhas</p>
                  <p className="text-base font-bold text-slate-900">{parseResult.rows.length}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <DollarSign className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">Investimento</p>
                  <p className="text-sm font-bold text-emerald-700 truncate">
                    {formatCurrencyBRL(parseResult.totalSpend)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Users className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">Campanhas</p>
                  <p className="text-base font-bold text-slate-900">
                    {parseResult.uniqueCampaigns.length}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">Conversas</p>
                  <p className="text-base font-bold text-emerald-700">
                    {formatNumberBR(parseResult.totalConversas)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Globe className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">LPV (Página)</p>
                  <p className="text-base font-bold text-violet-700">
                    {formatNumberBR(parseResult.totalVisualizacoesLp)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 font-medium">Período</p>
                  <p className="text-[11px] font-bold text-slate-900 truncate">
                    {parseResult.dateRange.min ? formatDateBR(parseResult.dateRange.min) : '-'} até{' '}
                    {parseResult.dateRange.max ? formatDateBR(parseResult.dateRange.max) : '-'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Column Mapping Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Mapeamento de Colunas</h3>
                <p className="text-xs text-slate-500">
                  Verifique ou ajuste a correspondência entre os campos da planilha e o banco de
                  dados.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Plataforma:</span>
                <Badge
                  onClick={() =>
                    handlePlatformChange(parseResult.platform === 'meta' ? 'google' : 'meta')
                  }
                  className={`cursor-pointer ${
                    parseResult.platform === 'meta' ? 'bg-blue-600' : 'bg-amber-600'
                  }`}
                >
                  {parseResult.platform === 'meta' ? 'Meta Ads' : 'Google Ads'} (Alternar)
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Date Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Data Início *</label>
                  <Badge variant="outline" className="text-[10px] text-indigo-700 bg-indigo-50">
                    Obrigatório
                  </Badge>
                </div>
                <Select
                  value={customMapping.dateField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('dateField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Campaign Name Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Campanha *</label>
                  <Badge variant="outline" className="text-[10px] text-indigo-700 bg-indigo-50">
                    Obrigatório
                  </Badge>
                </div>
                <Select
                  value={customMapping.campaignField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('campaignField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Estado Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Estado (UF)</label>
                  <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50">
                    Angelus
                  </Badge>
                </div>
                <Select
                  value={customMapping.estadoField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('estadoField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Objetivo / Tipo Campanha Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    {parseResult.platform === 'meta' ? 'Objetivo da Campanha' : 'Tipo de Campanha'}
                  </label>
                  <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50">
                    Angelus
                  </Badge>
                </div>
                <Select
                  value={
                    parseResult.platform === 'meta'
                      ? customMapping.objetivoField || '__NONE__'
                      : customMapping.tipoCampanhaField || '__NONE__'
                  }
                  onValueChange={(val) =>
                    handleMappingChange(
                      parseResult.platform === 'meta' ? 'objetivoField' : 'tipoCampanhaField',
                      val,
                    )
                  }
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Cost Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Custo / Valor Gasto (R$)
                  </label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    Métrica
                  </Badge>
                </div>
                <Select
                  value={customMapping.costField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('costField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Impressions Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Impressões</label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    Métrica
                  </Badge>
                </div>
                <Select
                  value={customMapping.impressionsField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('impressionsField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Clicks Field */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Cliques no Link</label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    Métrica
                  </Badge>
                </div>
                <Select
                  value={customMapping.clicksField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('clicksField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Conversas Iniciadas / WhatsApp */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Conversas Iniciadas
                  </label>
                  <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50">
                    Angelus
                  </Badge>
                </div>
                <Select
                  value={customMapping.conversasIniciadasField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('conversasIniciadasField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Visualizações LP */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Visualizações LP (LPV)
                  </label>
                  <Badge variant="outline" className="text-[10px] text-emerald-700 bg-emerald-50">
                    Angelus
                  </Badge>
                </div>
                <Select
                  value={customMapping.visualizacoesLpField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('visualizacoesLpField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Conversões / Leads */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Leads / Conversões</label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    Métrica
                  </Badge>
                </div>
                <Select
                  value={customMapping.conversionsField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('conversionsField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Reach (Meta only) */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Alcance (Usuários)</label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    {parseResult.platform === 'meta' ? 'Meta' : 'Ignorado Google'}
                  </Badge>
                </div>
                <Select
                  disabled={parseResult.platform === 'google'}
                  value={customMapping.reachField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('reachField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Interações (Google only) */}
              <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Interações</label>
                  <Badge variant="outline" className="text-[10px] text-slate-500">
                    Google Ads
                  </Badge>
                </div>
                <Select
                  value={customMapping.interacoesField || '__NONE__'}
                  onValueChange={(val) => handleMappingChange('interacoesField', val)}
                >
                  <SelectTrigger className="bg-white text-xs h-9">
                    <SelectValue placeholder="Selecione a coluna" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__" className="text-xs text-slate-400">
                      (Nenhum)
                    </SelectItem>
                    {parseResult.rawHeaders.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Table Preview (First 15 Rows) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Prévia dos Dados Processados
                </h3>
                <p className="text-xs text-slate-500">
                  Exibindo as 15 primeiras linhas normalizadas que serão inseridas.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Mostrando {Math.min(15, parseResult.rows.length)} de {parseResult.rows.length}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3">Campanha</th>
                    <th className="py-2.5 px-3">Objetivo / Tipo</th>
                    <th className="py-2.5 px-3 text-right">Gasto (R$)</th>
                    {parseResult.platform === 'meta' && (
                      <th className="py-2.5 px-3 text-right">Alcance</th>
                    )}
                    <th className="py-2.5 px-3 text-right">Impressões</th>
                    <th className="py-2.5 px-3 text-right">Cliques</th>
                    <th className="py-2.5 px-3 text-right">Conversas</th>
                    <th className="py-2.5 px-3 text-right">LPV</th>
                    <th className="py-2.5 px-3 text-right">Leads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parseResult.rows.slice(0, 15).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {formatDateBR(row.date)}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.estado ? (
                          <Badge variant="outline" className="text-[10px] bg-slate-50 font-mono">
                            {row.estado}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 max-w-xs truncate font-medium">
                        {row.campaignName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-indigo-50 text-indigo-700"
                        >
                          {row.objetivo || row.tipoCampanha || 'Padrão'}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {formatCurrencyBRL(row.cost)}
                      </td>
                      {parseResult.platform === 'meta' && (
                        <td className="py-2.5 px-3 text-right text-slate-700 font-mono">
                          {formatNumberBR(row.reach)}
                        </td>
                      )}
                      <td className="py-2.5 px-3 text-right text-slate-700 font-mono">
                        {formatNumberBR(row.impressions)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 font-mono">
                        {formatNumberBR(row.clicks)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-mono font-medium">
                        {row.conversasIniciadas ?? 0}
                      </td>
                      <td className="py-2.5 px-3 text-right text-violet-700 font-mono">
                        {row.visualizacoesLp ?? 0}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 font-mono font-semibold">
                        {row.conversions}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(1)}
              className="border-slate-300"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>

            <Button
              type="button"
              onClick={() => setStep(3)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
            >
              Avançar para Confirmação
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Confirm & Execute Import */}
      {step === 3 && parseResult && (
        <div className="space-y-6">
          {!importResult && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900">Resumo da Importação</h3>
                <p className="text-xs text-slate-500">
                  Revise o impacto no banco de dados antes de iniciar o processamento.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                  <p className="text-xs text-indigo-700 font-medium">
                    Registros de Métricas Diárias
                  </p>
                  <p className="text-2xl font-extrabold text-indigo-950 mt-1">
                    {parseResult.rows.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Linhas agregadas por campanha, período e estado
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-700 font-medium">Campanhas Identificadas</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {parseResult.uniqueCampaigns.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Novas serão criadas; existentes receberão metadados e métricas
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                  <p className="text-xs text-emerald-700 font-medium">Total de Investimento</p>
                  <p className="text-2xl font-extrabold text-emerald-950 mt-1">
                    {formatCurrencyBRL(parseResult.totalSpend)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Gasto consolidado no período selecionado
                  </p>
                </div>
              </div>

              {/* Progress bar during active import */}
              {isImporting && (
                <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-6">
                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                      {importPhaseText}
                    </span>
                    <span>{importProgress}%</span>
                  </div>
                  <Progress value={importProgress} className="h-2.5 bg-indigo-100" />
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isImporting}
                  onClick={() => setStep(2)}
                  className="border-slate-300"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar para Revisão
                </Button>

                <Button
                  type="button"
                  disabled={isImporting}
                  onClick={handleStartImport}
                  className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-medium shadow-md shadow-indigo-600/30"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Gravando no Banco de Dados…
                    </>
                  ) : (
                    <>
                      Confirmar e Iniciar Importação
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Import Success or Partial Error Result */}
          {importResult && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
                <CheckCircle2 className="h-8 w-8 stroke-[2.5]" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold text-slate-900">
                  Importação Concluída com Sucesso!
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Os dados da planilha foram consolidados e o painel já está atualizado.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto text-left">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Métricas Inseridas</p>
                  <p className="text-xl font-bold text-slate-900">{importResult.metricsInserted}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Campanhas Criadas</p>
                  <p className="text-xl font-bold text-indigo-600">
                    {importResult.campaignsCreated}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Campanhas Atualizadas</p>
                  <p className="text-xl font-bold text-slate-700">
                    {importResult.campaignsExisting}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Duplicados Tratados</p>
                  <p className="text-xl font-bold text-slate-500">{importResult.metricsSkipped}</p>
                </div>
              </div>

              {importResult.errors.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-left max-w-2xl mx-auto space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <AlertCircle className="h-4 w-4" />
                    <span>Avisos durante a importação ({importResult.errors.length}):</span>
                  </div>
                  <ul className="text-xs text-amber-700 list-disc list-inside space-y-1 max-h-32 overflow-y-auto">
                    {importResult.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                <Button
                  onClick={() => navigate('/')}
                  className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6"
                >
                  Ver Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <Button
                  variant="outline"
                  onClick={resetWizard}
                  className="w-full sm:w-auto border-slate-300"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Importar Outro Arquivo
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
