import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Clock,
  Sparkles,
  Info,
  Check,
  ChevronRight,
  ShieldCheck,
  Table as TableIcon,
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
import { parseExcelFile, type ParseResult } from '@/lib/excel'
import { importsService } from '@/services/marketing'
import type { ImportRecord, PlatformType } from '@/types'
import {
  formatCurrencyBRL,
  formatNumberBR,
  formatDateBR,
  formatCompactNumber,
} from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Importar() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Step state: 1: upload, 2: preview & map, 3: importing / done
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)

  // Available sheets when multi-sheet workbook is parsed
  const [availableSheets, setAvailableSheets] = useState<string[]>([])
  const [selectedSheet, setSelectedSheet] = useState<string>('')

  // Overrides & state
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformType>('meta')
  const [isExecuting, setIsExecuting] = useState(false)
  const [progressMsg, setProgressMsg] = useState('')
  const [progressPercent, setProgressPercent] = useState(0)
  const [recentImports, setRecentImports] = useState<ImportRecord[]>([])
  const [dragActive, setDragActive] = useState(false)

  const loadRecentImports = async () => {
    try {
      const recs = await importsService.getRecent(5)
      setRecentImports(recs)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    loadRecentImports()
  }, [])

  useRealtime('imports', () => loadRecentImports())

  const handleFileProcess = async (file: File, sheetToLoad?: string) => {
    setIsParsing(true)
    try {
      const res = await parseExcelFile(file, sheetToLoad || undefined)
      setParseResult(res)
      setSelectedPlatform(res.platform)
      setStep(2)

      if (res.errors.length > 0) {
        toast.warning('Planilha lida com alguns avisos.', {
          description: `${res.errors.length} aviso(s) detectado(s). Revise a pré-visualização.`,
        })
      } else {
        toast.success(
          res.isAngelusModel
            ? 'Modelo Angelus detectado com sucesso!'
            : 'Planilha processada com sucesso!',
        )
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar arquivo Excel.'
      toast.error('Erro na leitura do arquivo', { description: msg })
    } finally {
      setIsParsing(false)
    }
  }

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      setSelectedFile(file)
      handleFileProcess(file)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]
      if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
        toast.error('Formato não suportado', {
          description: 'Por favor, envie um arquivo .xlsx, .xls ou .csv da Angelus.',
        })
        return
      }
      setSelectedFile(file)
      handleFileProcess(file)
    }
  }

  const executeConfirmImport = async () => {
    if (!parseResult || !selectedFile) return
    setIsExecuting(true)
    setStep(3)
    setProgressPercent(10)
    setProgressMsg('Iniciando importação no banco de dados…')

    try {
      const result = await importsService.executeImport(
        selectedFile.name,
        selectedPlatform,
        parseResult.rows,
        (phase, percent) => {
          setProgressMsg(phase)
          setProgressPercent(percent)
        },
      )

      toast.success('Importação concluída!', {
        description: `${result.metricsInserted} métricas importadas e ${result.campaignsCreated} novas campanhas cadastradas.`,
      })
      await loadRecentImports()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar importação.'
      toast.error('Erro durante a importação', { description: msg })
    } finally {
      setIsExecuting(false)
    }
  }

  const resetAll = () => {
    setSelectedFile(null)
    setParseResult(null)
    setStep(1)
    setProgressPercent(0)
    setProgressMsg('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Step Indicator Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Importação de Planilha Angelus</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Importe dados das abas <strong>META_ADS</strong> ou <strong>GOOGLE_ADS</strong>. As
            colunas calculadas são recalculadas pelo sistema.
          </p>
        </div>

        {/* Steps Badge */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              step === 1
                ? 'bg-indigo-600 text-white'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {step > 1 ? <Check className="h-3.5 w-3.5" /> : <span>1</span>}
            <span>Upload</span>
          </div>

          <ChevronRight className="h-4 w-4 text-slate-300" />

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              step === 2
                ? 'bg-indigo-600 text-white'
                : step > 2
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-400'
            }`}
          >
            {step > 2 ? <Check className="h-3.5 w-3.5" /> : <span>2</span>}
            <span>Validação</span>
          </div>

          <ChevronRight className="h-4 w-4 text-slate-300" />

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              step === 3 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <span>3</span>
            <span>Conclusão</span>
          </div>
        </div>
      </div>

      {/* STEP 1: UPLOAD AREA */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <CardContent className="p-8">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-all duration-200 text-center ${
                    dragActive
                      ? 'border-indigo-500 bg-indigo-50/70 scale-[1.01]'
                      : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/70'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                    onChange={onFileInputChange}
                  />

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 shadow-sm mb-4">
                    <UploadCloud className="h-8 w-8" />
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    Arraste o arquivo Excel da Angelus ou clique para selecionar
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Suporta arquivos <strong>.xlsx</strong> e <strong>.csv</strong> com as abas
                    META_ADS ou GOOGLE_ADS preenchidas.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      ID
                    </Badge>
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      Data início / fim
                    </Badge>
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      Estado (PR, SC, RS)
                    </Badge>
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      Campanha
                    </Badge>
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      Objetivo / Tipo
                    </Badge>
                    <Badge variant="outline" className="text-[11px] bg-slate-50 font-normal">
                      Valor Gasto / Custo
                    </Badge>
                  </div>
                </div>

                {isParsing && (
                  <div className="mt-4 flex items-center justify-center gap-3 p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Lendo e mapeando as colunas da planilha Angelus…</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right column: Guide & recent imports */}
          <div className="space-y-6">
            <Card className="border-slate-200 shadow-sm bg-gradient-to-br from-indigo-900 to-slate-900 text-white">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <h4 className="font-bold text-sm">Estrutura Angelus</h4>
                </div>
                <div className="text-xs space-y-2.5 text-slate-300">
                  <p>
                    O sistema reconhece automaticamente os cabeçalhos de entrada e{' '}
                    <strong>ignora fórmulas calculadas</strong> (CTR, CPC, CPM, CPL,
                    Custo/conversa).
                  </p>
                  <div className="rounded-lg bg-white/10 p-2.5 border border-white/10 space-y-1">
                    <p className="font-semibold text-white">Abas Suportadas:</p>
                    <p className="text-[11px] text-indigo-200">
                      • <strong>META_ADS:</strong> Conjunto, Anúncio, Conversas, LPV
                    </p>
                    <p className="text-[11px] text-blue-200">
                      • <strong>GOOGLE_ADS:</strong> Tipo (Pesquisa, Display, PMax), Interações
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-500" />
                  Últimas Importações
                </h4>

                {recentImports.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Nenhuma importação registrada ainda.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentImports.map((imp) => (
                      <div
                        key={imp.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="truncate mr-2">
                          <p className="font-semibold text-slate-800 truncate">{imp.filename}</p>
                          <p className="text-[10px] text-slate-500">
                            {formatDateBR(imp.created)} • {imp.rows_imported} linhas
                          </p>
                        </div>
                        <Badge
                          className={`text-[10px] uppercase shrink-0 ${
                            imp.platform === 'meta'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {imp.platform}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* STEP 2: PREVIEW & VALIDATION */}
      {step === 2 && parseResult && (
        <div className="space-y-6">
          {/* Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 font-medium">Plataforma Detectada</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    className={`text-xs px-2.5 py-0.5 font-bold ${
                      selectedPlatform === 'meta'
                        ? 'bg-blue-600 text-white'
                        : 'bg-amber-600 text-white'
                    }`}
                  >
                    {selectedPlatform === 'meta' ? 'Meta Ads' : 'Google Ads'}
                  </Badge>
                  {parseResult.isAngelusModel && (
                    <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs py-1 px-2.5 flex items-center gap-1.5 shadow-sm font-semibold">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                      Modelo Angelus detectado
                    </Badge>
                  )}{' '}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 font-medium">Linhas & Campanhas</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {formatNumberBR(parseResult.rows.length)} linhas
                </p>
                <p className="text-[11px] text-slate-500">
                  {parseResult.uniqueCampaigns.length} campanhas únicas
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 font-medium">Investimento Mapeado</p>
                <p className="text-lg font-bold text-indigo-600 mt-0.5">
                  {formatCurrencyBRL(parseResult.totalSpend)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Período:{' '}
                  {parseResult.dateRange.min ? formatDateBR(parseResult.dateRange.min) : '—'} a{' '}
                  {parseResult.dateRange.max ? formatDateBR(parseResult.dateRange.max) : '—'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 font-medium">Conversas / LPV</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {formatNumberBR(parseResult.totalConversas)} conv.
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatNumberBR(parseResult.totalVisualizacoesLp)} views LP
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                <TableIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-950">
                  Pronto para importar {parseResult.rows.length} registros no banco
                </p>
                <p className="text-[11px] text-indigo-700">
                  Arquivo: <strong>{selectedFile?.name}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={resetAll} className="text-xs">
                Escolher Outro Arquivo
              </Button>
              <Button
                size="sm"
                onClick={executeConfirmImport}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-sm"
              >
                Confirmar & Salvar no Banco
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Preview Table */}
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-slate-600" />
                <h4 className="text-xs font-bold text-slate-900">
                  Pré-visualização dos Dados Mapeados (Primeiras 10 linhas)
                </h4>
              </div>
              <span className="text-[11px] text-slate-500">
                Colunas calculadas foram descartadas para recálculo automático
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Data início</th>
                    <th className="py-2.5 px-3">Data fim</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3">Campanha</th>
                    {selectedPlatform === 'meta' && (
                      <>
                        <th className="py-2.5 px-3">Conjunto</th>
                        <th className="py-2.5 px-3">Anúncio</th>
                        <th className="py-2.5 px-3">Objetivo da campanha</th>
                      </>
                    )}
                    {selectedPlatform === 'google' && (
                      <>
                        <th className="py-2.5 px-3">Tipo de campanha Google Ads</th>
                        <th className="py-2.5 px-3">Observação</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 text-right">Gasto (R$)</th>
                    <th className="py-2.5 px-3 text-right">Impressões</th>
                    {selectedPlatform === 'meta' && (
                      <th className="py-2.5 px-3 text-right">Alcance</th>
                    )}
                    <th className="py-2.5 px-3 text-right">Cliques</th>
                    <th className="py-2.5 px-3 text-right">Leads</th>
                    <th className="py-2.5 px-3 text-right">Conversas iniciadas</th>
                    <th className="py-2.5 px-3 text-right">Visualizações da página de destino</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parseResult.rows.slice(0, 10).map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap">
                        {formatDateBR(r.date)}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {r.dateEnd ? formatDateBR(r.dateEnd) : '—'}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {r.estado ? (
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {r.estado}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 max-w-[180px] truncate">
                        {r.campaignName}
                      </td>

                      {selectedPlatform === 'meta' && (
                        <>
                          <td className="py-2 px-3 text-slate-600 max-w-[120px] truncate">
                            {r.conjuntoAnuncios || '—'}
                          </td>
                          <td className="py-2 px-3 text-slate-600 max-w-[120px] truncate">
                            {r.anuncio || '—'}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <Badge variant="secondary" className="text-[10px]">
                              {r.objetivo || 'Geral'}
                            </Badge>
                          </td>
                        </>
                      )}

                      {selectedPlatform === 'google' && (
                        <>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <Badge variant="secondary" className="text-[10px]">
                              {r.tipoCampanha || 'Pesquisa'}
                            </Badge>
                          </td>
                          <td className="py-2 px-3 text-slate-500 max-w-[120px] truncate">
                            {r.observacao || '—'}
                          </td>
                        </>
                      )}

                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrencyBRL(r.cost)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {formatNumberBR(r.impressions)}
                      </td>
                      {selectedPlatform === 'meta' && (
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {formatNumberBR(r.reach)}
                        </td>
                      )}
                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {formatNumberBR(r.clicks)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {formatNumberBR(r.conversions)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-700 font-medium">
                        {r.conversasIniciadas ? formatNumberBR(r.conversasIniciadas) : '0'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                        {r.visualizacoesLp ? formatNumberBR(r.visualizacoesLp) : '0'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* STEP 3: EXECUTING / DONE */}
      {step === 3 && (
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-8 text-center max-w-lg mx-auto">
            {isExecuting ? (
              <div className="space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mx-auto animate-pulse">
                  <RefreshCw className="h-8 w-8 animate-spin" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Processando Importação…</h3>
                <p className="text-xs text-slate-500">{progressMsg}</p>
                <Progress value={progressPercent} className="h-2" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Importação Concluída com Sucesso!
                </h3>
                <p className="text-xs text-slate-500">
                  Todas as métricas foram integradas e os indicadores recalculados em tempo real no
                  Dashboard.
                </p>

                <div className="flex items-center justify-center gap-3 pt-4">
                  <Button variant="outline" onClick={resetAll} className="text-xs">
                    Importar Outro Arquivo
                  </Button>
                  <Button
                    onClick={() => navigate('/')}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
                  >
                    Ver no Dashboard
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
