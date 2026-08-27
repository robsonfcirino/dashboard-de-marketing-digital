import { useState, useEffect } from 'react'
import { UserCog, Plus, Pencil, Trash2, AlertCircle, Lightbulb } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { desenvGabiService } from '@/services/marketing'
import type { DesenvGabiRecord } from '@/types'
import { CONFIG_ESTADOS, CONFIG_CANAIS } from '@/types'
import { formatDateBR } from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function DesenvGabi() {
  const [records, setRecords] = useState<DesenvGabiRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<DesenvGabiRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<DesenvGabiRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    data: new Date().toISOString().slice(0, 10),
    periodo: '',
    estado: 'PR',
    canal: 'Meta Ads',
    tipo_objetivo: '',
    o_que_aconteceu: '',
    por_que_aconteceu: '',
    dados_sustentam: '',
    outras_explicacoes: '',
    acao_recomendada: '',
    revisao: '',
    aprendizado: '',
  })

  const loadData = async () => {
    try {
      const data = await desenvGabiService.getAll()
      setRecords(data)
    } catch (err) {
      console.error('Erro ao carregar desenvolvimento Gabi:', err)
      toast.error('Erro ao carregar registros de desenvolvimento.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('desenv_gabi', () => loadData())

  const openCreateModal = () => {
    setEditingRecord(null)
    setFormData({
      data: new Date().toISOString().slice(0, 10),
      periodo: '',
      estado: 'PR',
      canal: 'Meta Ads',
      tipo_objetivo: '',
      o_que_aconteceu: '',
      por_que_aconteceu: '',
      dados_sustentam: '',
      outras_explicacoes: '',
      acao_recomendada: '',
      revisao: '',
      aprendizado: '',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: DesenvGabiRecord) => {
    setEditingRecord(item)
    setFormData({
      data: item.data ? item.data.slice(0, 10) : '',
      periodo: item.periodo || '',
      estado: item.estado || 'PR',
      canal: item.canal || 'Meta Ads',
      tipo_objetivo: item.tipo_objetivo || '',
      o_que_aconteceu: item.o_que_aconteceu || '',
      por_que_aconteceu: item.por_que_aconteceu || '',
      dados_sustentam: item.dados_sustentam || '',
      outras_explicacoes: item.outras_explicacoes || '',
      acao_recomendada: item.acao_recomendada || '',
      revisao: item.revisao || '',
      aprendizado: item.aprendizado || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const payload = {
        data: formData.data ? `${formData.data} 00:00:00.000Z` : '',
        periodo: formData.periodo.trim(),
        estado: formData.estado,
        canal: formData.canal,
        tipo_objetivo: formData.tipo_objetivo.trim(),
        o_que_aconteceu: formData.o_que_aconteceu.trim(),
        por_que_aconteceu: formData.por_que_aconteceu.trim(),
        dados_sustentam: formData.dados_sustentam.trim(),
        outras_explicacoes: formData.outras_explicacoes.trim(),
        acao_recomendada: formData.acao_recomendada.trim(),
        revisao: formData.revisao.trim(),
        aprendizado: formData.aprendizado.trim(),
      }

      if (editingRecord) {
        await desenvGabiService.update(editingRecord.id, payload)
        toast.success('Registro de desenvolvimento atualizado!')
      } else {
        await desenvGabiService.create(payload)
        toast.success('Registro de desenvolvimento salvo!')
      }
      setIsModalOpen(false)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar registro.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!recordToDelete) return
    try {
      await desenvGabiService.delete(recordToDelete.id)
      toast.success('Registro excluído com sucesso.')
      setRecordToDelete(null)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir registro.'
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-600 text-white shadow-md shadow-emerald-600/30">
            <UserCog className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Desenvolvimento Técnico (Gabi)</h2>
            <p className="text-xs text-slate-500">
              Registro operacional individual: O que aconteceu, por que aconteceu, dados de suporte
              e reflexões.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Registro
        </Button>
      </div>

      {/* Table / Empty State */}
      {!isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 mb-4">
            <UserCog className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhum registro de desenvolvimento</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Utilize este espaço para reflexões aprofundadas sobre os resultados das campanhas.
          </p>
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar primeiro registro
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3.5">Data / Período</th>
                  <th className="py-3 px-3.5">Canal / UF</th>
                  <th className="py-3 px-3.5">Tipo / Objetivo</th>
                  <th className="py-3 px-3.5">O que aconteceu?</th>
                  <th className="py-3 px-3.5">Por que aconteceu?</th>
                  <th className="py-3 px-3.5">Dados que sustentam</th>
                  <th className="py-3 px-3.5">Ação & Revisão</th>
                  <th className="py-3 px-3.5">Aprendizado</th>
                  <th className="py-3 px-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">
                        {item.data ? formatDateBR(item.data) : '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.periodo || '—'}</p>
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

                    <td className="py-3 px-3.5 text-slate-900 max-w-[200px]">
                      <p className="line-clamp-2">{item.o_que_aconteceu || '—'}</p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-600 max-w-[200px]">
                      <p className="line-clamp-2">{item.por_que_aconteceu || '—'}</p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-700 max-w-[180px]">
                      <p className="line-clamp-2 text-indigo-950 font-mono text-[11px]">
                        {item.dados_sustentam || '—'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-800 max-w-[180px]">
                      <p className="line-clamp-1 font-medium">{item.acao_recomendada || '—'}</p>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{item.revisao}</p>
                    </td>

                    <td className="py-3 px-3.5 text-emerald-800 max-w-[180px]">
                      <p className="line-clamp-2 font-medium">{item.aprendizado || '—'}</p>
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
        <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingRecord ? 'Editar Registro' : 'Novo Registro de Desenvolvimento'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba DESENV_GABI da planilha Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Data</label>
                  <Input
                    type="date"
                    value={formData.data}
                    onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Período</label>
                  <Input
                    placeholder="Ex: Semana 18"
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
                  placeholder="Ex: WhatsApp / PMax"
                  value={formData.tipo_objetivo}
                  onChange={(e) => setFormData({ ...formData, tipo_objetivo: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">O que aconteceu?</label>
                <Textarea
                  placeholder="Fatos e comportamento observado"
                  value={formData.o_que_aconteceu}
                  onChange={(e) => setFormData({ ...formData, o_que_aconteceu: e.target.value })}
                  className="text-xs min-h-[50px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Por que aconteceu?</label>
                <Textarea
                  placeholder="Explicação técnica / hipótese de causa"
                  value={formData.por_que_aconteceu}
                  onChange={(e) => setFormData({ ...formData, por_que_aconteceu: e.target.value })}
                  className="text-xs min-h-[50px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Dados que sustentam</label>
                  <Input
                    placeholder="Métricas e números observados"
                    value={formData.dados_sustentam}
                    onChange={(e) => setFormData({ ...formData, dados_sustentam: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Outras explicações</label>
                  <Input
                    placeholder="Fatores externos ou sazonais"
                    value={formData.outras_explicacoes}
                    onChange={(e) =>
                      setFormData({ ...formData, outras_explicacoes: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Ação Recomendada</label>
                  <Input
                    placeholder="O que fazer em seguida"
                    value={formData.acao_recomendada}
                    onChange={(e) => setFormData({ ...formData, acao_recomendada: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Revisão</label>
                  <Input
                    placeholder="Como e quando checar"
                    value={formData.revisao}
                    onChange={(e) => setFormData({ ...formData, revisao: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Aprendizado</label>
                <Textarea
                  placeholder="Principal aprendizado fixado"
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
              Excluir Registro
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover este registro?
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
