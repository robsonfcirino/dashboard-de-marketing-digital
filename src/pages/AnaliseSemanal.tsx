import { useState, useEffect } from 'react'
import {
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  User,
  MapPin,
  HelpCircle,
  AlertCircle,
  CheckCircle2,
  Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { analiseSemanalService } from '@/services/marketing'
import type { AnaliseSemanalRecord } from '@/types'
import { CONFIG_ESTADOS, CONFIG_CANAIS, CONFIG_RESPONSAVEIS } from '@/types'
import { formatDateBR } from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function AnaliseSemanal() {
  const [records, setRecords] = useState<AnaliseSemanalRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCanal, setSelectedCanal] = useState<string>('all')

  // Modal create/edit
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<AnaliseSemanalRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<AnaliseSemanalRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    data_analise: new Date().toISOString().slice(0, 10),
    periodo_analisado: '',
    responsavel: 'Você',
    estado: 'PR',
    canal: 'Meta Ads',
    tipo_objetivo: '',
    problema_resultado: '',
    diagnostico: '',
    hipotese: '',
    evidencia: '',
    acao_recomendada: '',
    metrica_sucesso: '',
    data_revisao: '',
    resultado_apos_acao: '',
  })

  const loadData = async () => {
    try {
      const data = await analiseSemanalService.getAll()
      setRecords(data)
    } catch (err) {
      console.error('Erro ao carregar análise semanal:', err)
      toast.error('Erro ao carregar registros de análise semanal.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('analise_semanal', () => loadData())

  const openCreateModal = () => {
    setEditingRecord(null)
    setFormData({
      data_analise: new Date().toISOString().slice(0, 10),
      periodo_analisado: '',
      responsavel: 'Você',
      estado: 'PR',
      canal: 'Meta Ads',
      tipo_objetivo: '',
      problema_resultado: '',
      diagnostico: '',
      hipotese: '',
      evidencia: '',
      acao_recomendada: '',
      metrica_sucesso: '',
      data_revisao: '',
      resultado_apos_acao: '',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: AnaliseSemanalRecord) => {
    setEditingRecord(item)
    setFormData({
      data_analise: item.data_analise ? item.data_analise.slice(0, 10) : '',
      periodo_analisado: item.periodo_analisado || '',
      responsavel: item.responsavel || 'Você',
      estado: item.estado || 'PR',
      canal: item.canal || 'Meta Ads',
      tipo_objetivo: item.tipo_objetivo || '',
      problema_resultado: item.problema_resultado || '',
      diagnostico: item.diagnostico || '',
      hipotese: item.hipotese || '',
      evidencia: item.evidencia || '',
      acao_recomendada: item.acao_recomendada || '',
      metrica_sucesso: item.metrica_sucesso || '',
      data_revisao: item.data_revisao ? item.data_revisao.slice(0, 10) : '',
      resultado_apos_acao: item.resultado_apos_acao || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const payload = {
        data_analise: formData.data_analise ? `${formData.data_analise} 00:00:00.000Z` : '',
        periodo_analisado: formData.periodo_analisado.trim(),
        responsavel: formData.responsavel,
        estado: formData.estado,
        canal: formData.canal,
        tipo_objetivo: formData.tipo_objetivo.trim(),
        problema_resultado: formData.problema_resultado.trim(),
        diagnostico: formData.diagnostico.trim(),
        hipotese: formData.hipotese.trim(),
        evidencia: formData.evidencia.trim(),
        acao_recomendada: formData.acao_recomendada.trim(),
        metrica_sucesso: formData.metrica_sucesso.trim(),
        data_revisao: formData.data_revisao ? `${formData.data_revisao} 00:00:00.000Z` : undefined,
        resultado_apos_acao: formData.resultado_apos_acao.trim(),
      }

      if (editingRecord) {
        await analiseSemanalService.update(editingRecord.id, payload)
        toast.success('Análise semanal atualizada!')
      } else {
        await analiseSemanalService.create(payload)
        toast.success('Análise semanal registrada!')
      }
      setIsModalOpen(false)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar análise semanal.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!recordToDelete) return
    try {
      await analiseSemanalService.delete(recordToDelete.id)
      toast.success('Registro excluído com sucesso.')
      setRecordToDelete(null)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir registro.'
      toast.error(msg)
    }
  }

  const filteredRecords = records.filter((r) => {
    if (selectedCanal === 'all') return true
    return r.canal === selectedCanal
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-600/30">
            <ClipboardList className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Análise Semanal (Operacional)</h2>
            <p className="text-xs text-slate-500">
              Registro operacional e de aprendizagem contínua: hipóteses, evidências, ações e
              revisão.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Nova Análise
        </Button>
      </div>

      {/* Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setSelectedCanal('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedCanal === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos os Canais ({records.length})
          </button>
          {CONFIG_CANAIS.map((canal) => (
            <button
              key={canal}
              type="button"
              onClick={() => setSelectedCanal(canal)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                selectedCanal === canal
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {canal} ({records.filter((r) => r.canal === canal).length})
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <strong>{filteredRecords.length}</strong> análises registradas
        </p>
      </div>

      {/* Empty State / Table */}
      {!isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-4">
            <ClipboardList className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhuma análise semanal cadastrada</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Cadastre os aprendizados e as ações tomadas com base nas métricas de performance da
            semana.
          </p>
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar primeira análise
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3.5">Data / Período</th>
                  <th className="py-3 px-3.5">Resp. / Estado</th>
                  <th className="py-3 px-3.5">Canal / Tipo</th>
                  <th className="py-3 px-3.5">Problema / Resultado</th>
                  <th className="py-3 px-3.5">Diagnóstico & Hipótese</th>
                  <th className="py-3 px-3.5">Ação Recomendada</th>
                  <th className="py-3 px-3.5">Métrica Sucesso / Revisão</th>
                  <th className="py-3 px-3.5">Resultado pós Ação</th>
                  <th className="py-3 px-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">
                        {item.data_analise ? formatDateBR(item.data_analise) : '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.periodo_analisado || 'Sem período'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[10px] bg-slate-100">
                          {item.responsavel || 'Você'}
                        </Badge>
                        {item.estado && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono bg-slate-50 text-slate-700"
                          >
                            {item.estado}
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <Badge
                        className={`text-[10px] ${
                          item.canal?.toLowerCase().includes('meta')
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.canal || 'Geral'}
                      </Badge>
                      {item.tipo_objetivo && (
                        <p className="text-[11px] text-slate-600 mt-0.5 truncate max-w-[120px]">
                          {item.tipo_objetivo}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3.5 text-slate-800 max-w-[180px]">
                      <p className="line-clamp-2">{item.problema_resultado || '—'}</p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-600 max-w-[200px]">
                      <p className="font-medium text-slate-800 line-clamp-1">
                        {item.diagnostico || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 italic">
                        {item.hipotese}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-800 max-w-[180px]">
                      <p className="line-clamp-2 text-indigo-950 font-medium">
                        {item.acao_recomendada || '—'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <p className="text-emerald-700 font-medium">{item.metrica_sucesso || '—'}</p>
                      {item.data_revisao && (
                        <p className="text-[10px] text-slate-400">
                          Rev: {formatDateBR(item.data_revisao)}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3.5 text-slate-700 max-w-[160px]">
                      <p className="line-clamp-2">{item.resultado_apos_acao || '—'}</p>
                    </td>

                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(item)}
                          className="h-8 w-8 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setRecordToDelete(item)}
                          className="h-8 w-8 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingRecord ? 'Editar Análise Semanal' : 'Nova Análise Semanal'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba ANALISE_SEMANAL do modelo Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              {/* Row 1: Data, Período, Responsável */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Data da Análise</label>
                  <Input
                    type="date"
                    required
                    value={formData.data_analise}
                    onChange={(e) => setFormData({ ...formData, data_analise: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Período Analisado</label>
                  <Input
                    placeholder="Ex: 01/05 a 07/05"
                    value={formData.periodo_analisado}
                    onChange={(e) =>
                      setFormData({ ...formData, periodo_analisado: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Responsável</label>
                  <Select
                    value={formData.responsavel}
                    onValueChange={(val) => setFormData({ ...formData, responsavel: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Responsável" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONFIG_RESPONSAVEIS.map((r) => (
                        <SelectItem key={r} value={r} className="text-xs">
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Estado, Canal, Tipo/Objetivo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Estado (UF)</label>
                  <Select
                    value={formData.estado}
                    onValueChange={(val) => setFormData({ ...formData, estado: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONFIG_ESTADOS.map((uf) => (
                        <SelectItem key={uf} value={uf} className="text-xs font-mono">
                          {uf}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Canal</label>
                  <Select
                    value={formData.canal}
                    onValueChange={(val) => setFormData({ ...formData, canal: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Canal" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONFIG_CANAIS.map((c) => (
                        <SelectItem key={c} value={c} className="text-xs">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Tipo de Campanha/Objetivo</label>
                  <Input
                    placeholder="Ex: Cadastro / Pesquisa"
                    value={formData.tipo_objetivo}
                    onChange={(e) => setFormData({ ...formData, tipo_objetivo: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              {/* Problema / Resultado */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Problema / Resultado</label>
                <Textarea
                  placeholder="O que aconteceu de positivo ou negativo na performance?"
                  value={formData.problema_resultado}
                  onChange={(e) => setFormData({ ...formData, problema_resultado: e.target.value })}
                  className="text-xs min-h-[60px]"
                />
              </div>

              {/* Diagnóstico & Hipótese */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Diagnóstico</label>
                  <Textarea
                    placeholder="Qual a causa raiz observada?"
                    value={formData.diagnostico}
                    onChange={(e) => setFormData({ ...formData, diagnostico: e.target.value })}
                    className="text-xs min-h-[60px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Hipótese</label>
                  <Textarea
                    placeholder="O que você supõe que vai resolver?"
                    value={formData.hipotese}
                    onChange={(e) => setFormData({ ...formData, hipotese: e.target.value })}
                    className="text-xs min-h-[60px]"
                  />
                </div>
              </div>

              {/* Evidência & Ação Recomendada */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Evidência (Dados)</label>
                  <Input
                    placeholder="Ex: CTR caiu 40%, CPC subiu de R$0.80 para R$1.50"
                    value={formData.evidencia}
                    onChange={(e) => setFormData({ ...formData, evidencia: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Ação Recomendada</label>
                  <Input
                    placeholder="Ex: Pausar criativo saturado e testar 2 novos ganchos"
                    value={formData.acao_recomendada}
                    onChange={(e) => setFormData({ ...formData, acao_recomendada: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              {/* Métrica de Sucesso, Data Revisão, Resultado após Ação */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Métrica de Sucesso</label>
                  <Input
                    placeholder="Ex: CPL <= R$20"
                    value={formData.metrica_sucesso}
                    onChange={(e) => setFormData({ ...formData, metrica_sucesso: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Data de Revisão</label>
                  <Input
                    type="date"
                    value={formData.data_revisao}
                    onChange={(e) => setFormData({ ...formData, data_revisao: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Resultado após Ação</label>
                  <Input
                    placeholder="Ex: CPL normalizou em R$18,40"
                    value={formData.resultado_apos_acao}
                    onChange={(e) =>
                      setFormData({ ...formData, resultado_apos_acao: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
              >
                {isSaving ? 'Salvando…' : editingRecord ? 'Atualizar Análise' : 'Salvar Análise'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!recordToDelete} onOpenChange={(open) => !open && setRecordToDelete(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-rose-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Excluir Registro
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja excluir este registro de análise semanal?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecordToDelete(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              className="text-xs font-medium"
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
