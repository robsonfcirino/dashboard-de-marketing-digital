import { useState, useEffect } from 'react'
import { Stethoscope, Plus, Pencil, Trash2, AlertCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { diagnosticosService } from '@/services/marketing'
import type { DiagnosticoRecord } from '@/types'
import { useRealtime } from '@/hooks/use-realtime'

export default function Diagnosticos() {
  const [records, setRecords] = useState<DiagnosticoRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<DiagnosticoRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<DiagnosticoRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    sintoma: '',
    pergunta_investigacao: '',
    possiveis_causas: '',
    dados_verificar: '',
    diagnostico_observado: '',
    hipotese: '',
    acao: '',
    aprendizado: '',
  })

  const loadData = async () => {
    try {
      const data = await diagnosticosService.getAll()
      setRecords(data)
    } catch (err) {
      console.error('Erro ao carregar diagnósticos:', err)
      toast.error('Erro ao carregar base de diagnósticos.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('diagnosticos', () => loadData())

  const openCreateModal = () => {
    setEditingRecord(null)
    setFormData({
      sintoma: '',
      pergunta_investigacao: '',
      possiveis_causas: '',
      dados_verificar: '',
      diagnostico_observado: '',
      hipotese: '',
      acao: '',
      aprendizado: '',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: DiagnosticoRecord) => {
    setEditingRecord(item)
    setFormData({
      sintoma: item.sintoma || '',
      pergunta_investigacao: item.pergunta_investigacao || '',
      possiveis_causas: item.possiveis_causas || '',
      dados_verificar: item.dados_verificar || '',
      diagnostico_observado: item.diagnostico_observado || '',
      hipotese: item.hipotese || '',
      acao: item.acao || '',
      aprendizado: item.aprendizado || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.sintoma.trim()) {
      toast.error('Informe o sintoma do diagnóstico.')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        sintoma: formData.sintoma.trim(),
        pergunta_investigacao: formData.pergunta_investigacao.trim(),
        possiveis_causas: formData.possiveis_causas.trim(),
        dados_verificar: formData.dados_verificar.trim(),
        diagnostico_observado: formData.diagnostico_observado.trim(),
        hipotese: formData.hipotese.trim(),
        acao: formData.acao.trim(),
        aprendizado: formData.aprendizado.trim(),
      }

      if (editingRecord) {
        await diagnosticosService.update(editingRecord.id, payload)
        toast.success('Diagnóstico atualizado!')
      } else {
        await diagnosticosService.create(payload)
        toast.success('Diagnóstico cadastrado!')
      }
      setIsModalOpen(false)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar diagnóstico.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!recordToDelete) return
    try {
      await diagnosticosService.delete(recordToDelete.id)
      toast.success('Diagnóstico excluído com sucesso.')
      setRecordToDelete(null)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir diagnóstico.'
      toast.error(msg)
    }
  }

  const filtered = records.filter((r) => {
    if (!searchTerm.trim()) return true
    const q = searchTerm.toLowerCase()
    return (
      r.sintoma?.toLowerCase().includes(q) ||
      r.possiveis_causas?.toLowerCase().includes(q) ||
      r.diagnostico_observado?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-500 to-pink-600 text-white shadow-md shadow-pink-600/30">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Diagnósticos & Guia de Investigação
            </h2>
            <p className="text-xs text-slate-500">
              Registro operacional: Sintomas, perguntas de investigação, possíveis causas e
              aprendizados.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Diagnóstico
        </Button>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por sintoma, causa ou diagnóstico…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
        <p className="text-xs text-slate-500">
          <strong>{filtered.length}</strong> diagnósticos
        </p>
      </div>

      {!isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
            <Stethoscope className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhum diagnóstico registrado</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Cadastre os sintomas comuns (ex: CPL aumentou, CTR diminuiu) e o roteiro de
            investigação.
          </p>
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar primeiro diagnóstico
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Sintoma</th>
                  <th className="py-3 px-4">Pergunta de Investigação</th>
                  <th className="py-3 px-4">Possíveis Causas</th>
                  <th className="py-3 px-4">Dados a Verificar</th>
                  <th className="py-3 px-4">Diagnóstico Observado</th>
                  <th className="py-3 px-4">Hipótese / Ação</th>
                  <th className="py-3 px-4">Aprendizado</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-rose-700 whitespace-nowrap">
                      {item.sintoma}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-[200px]">
                      {item.pergunta_investigacao || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[180px]">
                      {item.possiveis_causas || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-[160px]">
                      <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-700">
                        {item.dados_verificar || 'Geral'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-[180px]">
                      {item.diagnostico_observado || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-[180px]">
                      <p className="font-medium text-indigo-900">{item.acao || '—'}</p>
                      {item.hipotese && (
                        <p className="text-[11px] text-slate-500 italic mt-0.5">{item.hipotese}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-800 max-w-[180px]">
                      {item.aprendizado || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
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
              <DialogTitle>{editingRecord ? 'Editar Diagnóstico' : 'Novo Diagnóstico'}</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba DIAGNOSTICO da planilha Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Sintoma *</label>
                <Input
                  required
                  placeholder="Ex: CPL aumentou, CTR diminuiu, Conversas caíram"
                  value={formData.sintoma}
                  onChange={(e) => setFormData({ ...formData, sintoma: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Pergunta de Investigação</label>
                <Input
                  placeholder="Ex: O CPC subiu ou a taxa de conversão da LP caiu?"
                  value={formData.pergunta_investigacao}
                  onChange={(e) =>
                    setFormData({ ...formData, pergunta_investigacao: e.target.value })
                  }
                  className="h-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Possíveis Causas</label>
                  <Input
                    placeholder="Ex: Fadiga de criativo, CPM alto, LP lenta"
                    value={formData.possiveis_causas}
                    onChange={(e) => setFormData({ ...formData, possiveis_causas: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Dados a Verificar</label>
                  <Input
                    placeholder="Ex: CTR, CPC, Frequência, Conversões"
                    value={formData.dados_verificar}
                    onChange={(e) => setFormData({ ...formData, dados_verificar: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Diagnóstico Observado</label>
                <Textarea
                  placeholder="O que os dados confirmaram na prática?"
                  value={formData.diagnostico_observado}
                  onChange={(e) =>
                    setFormData({ ...formData, diagnostico_observado: e.target.value })
                  }
                  className="text-xs min-h-[50px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Hipótese</label>
                  <Input
                    placeholder="Hipótese de ajuste"
                    value={formData.hipotese}
                    onChange={(e) => setFormData({ ...formData, hipotese: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Ação</label>
                  <Input
                    placeholder="Ação executada"
                    value={formData.acao}
                    onChange={(e) => setFormData({ ...formData, acao: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Aprendizado</label>
                <Textarea
                  placeholder="O que aprendemos para não repetir ou replicar o sucesso?"
                  value={formData.aprendizado}
                  onChange={(e) => setFormData({ ...formData, aprendizado: e.target.value })}
                  className="text-xs min-h-[50px]"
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
              Excluir Diagnóstico
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover este diagnóstico para{' '}
              <strong>"{recordToDelete?.sintoma}"</strong>?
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
