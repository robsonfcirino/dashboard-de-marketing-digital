import { useState, useEffect } from 'react'
import { BarChart3, Plus, Pencil, Trash2, AlertCircle, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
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
import { benchmarksService } from '@/services/marketing'
import type { BenchmarkRecord } from '@/types'
import { CONFIG_ESTADOS, CONFIG_CANAIS } from '@/types'
import { formatCurrencyBRL, formatNumberBR } from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Benchmarks() {
  const [records, setRecords] = useState<BenchmarkRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCanal, setSelectedCanal] = useState<string>('all')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<BenchmarkRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<BenchmarkRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    periodo: '',
    estado: 'PR',
    canal: 'Meta Ads',
    tipo_objetivo: '',
    investimento: '',
    impressoes: '',
    cliques: '',
    leads_conversoes: '',
    conversas: '',
    custo_principal: '',
    observacoes: '',
  })

  const loadData = async () => {
    try {
      const data = await benchmarksService.getAll()
      setRecords(data)
    } catch (err) {
      console.error('Erro ao carregar benchmarks:', err)
      toast.error('Erro ao carregar histórico de benchmarks.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('benchmarks', () => loadData())

  const openCreateModal = () => {
    setEditingRecord(null)
    setFormData({
      periodo: 'Q1 / 2025',
      estado: 'PR',
      canal: 'Meta Ads',
      tipo_objetivo: '',
      investimento: '',
      impressoes: '',
      cliques: '',
      leads_conversoes: '',
      conversas: '',
      custo_principal: '',
      observacoes: '',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: BenchmarkRecord) => {
    setEditingRecord(item)
    setFormData({
      periodo: item.periodo || '',
      estado: item.estado || 'PR',
      canal: item.canal || 'Meta Ads',
      tipo_objetivo: item.tipo_objetivo || '',
      investimento: item.investimento !== undefined ? String(item.investimento) : '',
      impressoes: item.impressoes !== undefined ? String(item.impressoes) : '',
      cliques: item.cliques !== undefined ? String(item.cliques) : '',
      leads_conversoes: item.leads_conversoes !== undefined ? String(item.leads_conversoes) : '',
      conversas: item.conversas !== undefined ? String(item.conversas) : '',
      custo_principal: item.custo_principal !== undefined ? String(item.custo_principal) : '',
      observacoes: item.observacoes || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const payload = {
        periodo: formData.periodo.trim(),
        estado: formData.estado,
        canal: formData.canal,
        tipo_objetivo: formData.tipo_objetivo.trim(),
        investimento: formData.investimento
          ? parseFloat(formData.investimento.replace(',', '.'))
          : 0,
        impressoes: formData.impressoes ? parseInt(formData.impressoes, 10) : 0,
        cliques: formData.cliques ? parseInt(formData.cliques, 10) : 0,
        leads_conversoes: formData.leads_conversoes ? parseInt(formData.leads_conversoes, 10) : 0,
        conversas: formData.conversas ? parseInt(formData.conversas, 10) : 0,
        custo_principal: formData.custo_principal
          ? parseFloat(formData.custo_principal.replace(',', '.'))
          : 0,
        observacoes: formData.observacoes.trim(),
      }

      if (editingRecord) {
        await benchmarksService.update(editingRecord.id, payload)
        toast.success('Benchmark atualizado com sucesso!')
      } else {
        await benchmarksService.create(payload)
        toast.success('Benchmark registrado com sucesso!')
      }
      setIsModalOpen(false)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar benchmark.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!recordToDelete) return
    try {
      await benchmarksService.delete(recordToDelete.id)
      toast.success('Benchmark excluído com sucesso.')
      setRecordToDelete(null)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir benchmark.'
      toast.error(msg)
    }
  }

  const filtered = records.filter((r) => {
    if (selectedCanal === 'all') return true
    return r.canal === selectedCanal
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/30">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Histórico de Benchmarks</h2>
            <p className="text-xs text-slate-500">
              Registro de referência histórica por período, estado, canal e tipo de campanha.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Benchmark
        </Button>
      </div>

      {/* Filters */}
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
          {CONFIG_CANAIS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCanal(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                selectedCanal === c
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {c} ({records.filter((r) => r.canal === c).length})
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <strong>{filtered.length}</strong> referências históricas
        </p>
      </div>

      {/* Table / Empty State */}
      {!isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600 mb-4">
            <BarChart3 className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhum benchmark cadastrado</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Registre os números consolidados de períodos anteriores para comparar evolução de
            custos.
          </p>
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar primeiro benchmark
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3.5">Período</th>
                  <th className="py-3 px-3.5">Canal / UF</th>
                  <th className="py-3 px-3.5">Tipo / Objetivo</th>
                  <th className="py-3 px-3.5 text-right">Investimento</th>
                  <th className="py-3 px-3.5 text-right">Impressões</th>
                  <th className="py-3 px-3.5 text-right">Cliques</th>
                  <th className="py-3 px-3.5 text-right">Leads</th>
                  <th className="py-3 px-3.5 text-right">Conversas</th>
                  <th className="py-3 px-3.5 text-right">Custo Principal</th>
                  <th className="py-3 px-3.5">Observações</th>
                  <th className="py-3 px-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {item.periodo || '—'}
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          className={`text-[10px] ${
                            item.canal?.toLowerCase().includes('meta')
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.canal || 'Meta'}
                        </Badge>
                        {item.estado && (
                          <Badge variant="outline" className="text-[10px] font-mono bg-slate-50">
                            {item.estado}
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3.5 text-slate-700 whitespace-nowrap">
                      {item.tipo_objetivo || '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {item.investimento ? formatCurrencyBRL(item.investimento) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {item.impressoes ? formatNumberBR(item.impressoes) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {item.cliques ? formatNumberBR(item.cliques) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                      {item.leads_conversoes ? formatNumberBR(item.leads_conversoes) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono text-emerald-700 font-medium">
                      {item.conversas ? formatNumberBR(item.conversas) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-right font-mono font-bold text-indigo-700 whitespace-nowrap">
                      {item.custo_principal ? formatCurrencyBRL(item.custo_principal) : '—'}
                    </td>

                    <td className="py-3 px-3.5 text-slate-500 max-w-[200px] truncate">
                      {item.observacoes || '—'}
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

      {/* Create / Edit Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingRecord ? 'Editar Benchmark' : 'Novo Benchmark'}</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba BENCHMARK da planilha Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Período</label>
                  <Input
                    required
                    placeholder="Ex: Jan/2025 ou Q1/2025"
                    value={formData.periodo}
                    onChange={(e) => setFormData({ ...formData, periodo: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Estado (UF)</label>
                  <Select
                    value={formData.estado}
                    onValueChange={(val) => setFormData({ ...formData, estado: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="UF" />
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
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Tipo de Campanha / Objetivo</label>
                <Input
                  placeholder="Ex: Cadastro / Tráfego WhatsApp"
                  value={formData.tipo_objetivo}
                  onChange={(e) => setFormData({ ...formData, tipo_objetivo: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Investimento (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 5000.00"
                    value={formData.investimento}
                    onChange={(e) => setFormData({ ...formData, investimento: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Impressões</label>
                  <Input
                    type="number"
                    placeholder="Ex: 150000"
                    value={formData.impressoes}
                    onChange={(e) => setFormData({ ...formData, impressoes: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Cliques</label>
                  <Input
                    type="number"
                    placeholder="Ex: 3500"
                    value={formData.cliques}
                    onChange={(e) => setFormData({ ...formData, cliques: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Leads / Conversões</label>
                  <Input
                    type="number"
                    placeholder="Ex: 250"
                    value={formData.leads_conversoes}
                    onChange={(e) => setFormData({ ...formData, leads_conversoes: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Conversas Iniciadas</label>
                  <Input
                    type="number"
                    placeholder="Ex: 180"
                    value={formData.conversas}
                    onChange={(e) => setFormData({ ...formData, conversas: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Custo Principal (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 20.00"
                    value={formData.custo_principal}
                    onChange={(e) => setFormData({ ...formData, custo_principal: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Observações</label>
                <Input
                  placeholder="Contexto ou notas do período"
                  value={formData.observacoes}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  className="h-8 text-xs"
                />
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
                {isSaving ? 'Salvando…' : editingRecord ? 'Atualizar' : 'Salvar'}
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
              Excluir Benchmark
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover este benchmark?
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
