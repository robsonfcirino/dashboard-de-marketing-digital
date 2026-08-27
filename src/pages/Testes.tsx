import { useState, useEffect } from 'react'
import { FlaskConical, Plus, Pencil, Trash2, AlertCircle, Filter } from 'lucide-react'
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
import { testesService } from '@/services/marketing'
import type { TesteRecord } from '@/types'
import {
  CONFIG_ESTADOS,
  CONFIG_CANAIS,
  CONFIG_RESPONSAVEIS,
  CONFIG_TIPOS_TESTE,
  CONFIG_STATUS,
} from '@/types'
import { formatDateBR } from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Testes() {
  const [records, setRecords] = useState<TesteRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<TesteRecord | null>(null)
  const [recordToDelete, setRecordToDelete] = useState<TesteRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    id_teste: '',
    data_criacao: new Date().toISOString().slice(0, 10),
    responsavel: 'Você',
    tipo: 'Criativo',
    estado: 'PR',
    canal: 'Meta Ads',
    hipotese: '',
    variavel_alterada: '',
    metrica_primaria: 'CPL',
    baseline: '',
    meta: '',
    data_inicio: '',
    data_fim: '',
    resultado: '',
    conclusao: '',
    proximo_passo: '',
    status: 'Em andamento',
  })

  const loadData = async () => {
    try {
      const data = await testesService.getAll()
      setRecords(data)
    } catch (err) {
      console.error('Erro ao carregar testes:', err)
      toast.error('Erro ao carregar base de testes.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('testes', () => loadData())

  const openCreateModal = () => {
    setEditingRecord(null)
    setFormData({
      id_teste: `T-${records.length + 1}`,
      data_criacao: new Date().toISOString().slice(0, 10),
      responsavel: 'Você',
      tipo: 'Criativo',
      estado: 'PR',
      canal: 'Meta Ads',
      hipotese: '',
      variavel_alterada: '',
      metrica_primaria: 'CPL',
      baseline: '',
      meta: '',
      data_inicio: new Date().toISOString().slice(0, 10),
      data_fim: '',
      resultado: '',
      conclusao: '',
      proximo_passo: '',
      status: 'Em andamento',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: TesteRecord) => {
    setEditingRecord(item)
    setFormData({
      id_teste: item.id_teste || '',
      data_criacao: item.data_criacao ? item.data_criacao.slice(0, 10) : '',
      responsavel: item.responsavel || 'Você',
      tipo: item.tipo || 'Criativo',
      estado: item.estado || 'PR',
      canal: item.canal || 'Meta Ads',
      hipotese: item.hipotese || '',
      variavel_alterada: item.variavel_alterada || '',
      metrica_primaria: item.metrica_primaria || 'CPL',
      baseline: item.baseline || '',
      meta: item.meta || '',
      data_inicio: item.data_inicio ? item.data_inicio.slice(0, 10) : '',
      data_fim: item.data_fim ? item.data_fim.slice(0, 10) : '',
      resultado: item.resultado || '',
      conclusao: item.conclusao || '',
      proximo_passo: item.proximo_passo || '',
      status: item.status || 'Em andamento',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const payload = {
        id_teste: formData.id_teste.trim(),
        data_criacao: formData.data_criacao ? `${formData.data_criacao} 00:00:00.000Z` : '',
        responsavel: formData.responsavel,
        tipo: formData.tipo,
        estado: formData.estado,
        canal: formData.canal,
        hipotese: formData.hipotese.trim(),
        variavel_alterada: formData.variavel_alterada.trim(),
        metrica_primaria: formData.metrica_primaria.trim(),
        baseline: formData.baseline.trim(),
        meta: formData.meta.trim(),
        data_inicio: formData.data_inicio ? `${formData.data_inicio} 00:00:00.000Z` : undefined,
        data_fim: formData.data_fim ? `${formData.data_fim} 00:00:00.000Z` : undefined,
        resultado: formData.resultado.trim(),
        conclusao: formData.conclusao.trim(),
        proximo_passo: formData.proximo_passo.trim(),
        status: formData.status,
      }

      if (editingRecord) {
        await testesService.update(editingRecord.id, payload)
        toast.success('Teste atualizado com sucesso!')
      } else {
        await testesService.create(payload)
        toast.success('Teste registrado com sucesso!')
      }
      setIsModalOpen(false)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar teste.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!recordToDelete) return
    try {
      await testesService.delete(recordToDelete.id)
      toast.success('Teste excluído com sucesso.')
      setRecordToDelete(null)
      loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir teste.'
      toast.error(msg)
    }
  }

  const filtered = records.filter((r) => {
    if (selectedStatus === 'all') return true
    return r.status === selectedStatus
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-indigo-600/30">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Testes A/B & Experimentação</h2>
            <p className="text-xs text-slate-500">
              Registro operacional de testes: hipótese, variável, métrica primária, baseline, meta e
              conclusão.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Teste
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setSelectedStatus('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedStatus === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos os Testes ({records.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedStatus('Em andamento')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedStatus === 'Em andamento'
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Em andamento ({records.filter((r) => r.status === 'Em andamento').length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedStatus('Concluído')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedStatus === 'Concluído'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Concluídos ({records.filter((r) => r.status === 'Concluído').length})
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <strong>{filtered.length}</strong> experimentos
        </p>
      </div>

      {/* Table / Empty State */}
      {!isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 mb-4">
            <FlaskConical className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhum teste registrado</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Documente seus testes de criativos, públicos, ofertas e páginas para acelerar
            aprendizados.
          </p>
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar primeiro teste
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3.5">ID / Data</th>
                  <th className="py-3 px-3.5">Tipo / Resp.</th>
                  <th className="py-3 px-3.5">Canal / UF</th>
                  <th className="py-3 px-3.5">Hipótese & Variável</th>
                  <th className="py-3 px-3.5">Métrica / Baseline / Meta</th>
                  <th className="py-3 px-3.5">Período</th>
                  <th className="py-3 px-3.5">Resultado & Conclusão</th>
                  <th className="py-3 px-3.5">Status</th>
                  <th className="py-3 px-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <p className="font-bold text-slate-900 font-mono">
                        {item.id_teste || 'TEST'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {item.data_criacao ? formatDateBR(item.data_criacao) : '—'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <Badge
                        variant="secondary"
                        className="text-[10px] bg-purple-50 text-purple-700 font-medium"
                      >
                        {item.tipo || 'Criativo'}
                      </Badge>
                      <p className="text-[10px] text-slate-500 mt-0.5">{item.responsavel}</p>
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

                    <td className="py-3 px-3.5 text-slate-800 max-w-[200px]">
                      <p className="font-medium text-slate-900 line-clamp-1">
                        {item.hipotese || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        Var: {item.variavel_alterada}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {item.metrica_primaria || 'CPL'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Base: {item.baseline || '—'} → Meta: {item.meta || '—'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap text-[11px] text-slate-600">
                      <p>{item.data_inicio ? formatDateBR(item.data_inicio) : '—'}</p>
                      <p className="text-slate-400">
                        até {item.data_fim ? formatDateBR(item.data_fim) : '—'}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 text-slate-800 max-w-[200px]">
                      <p className="font-medium text-emerald-800 line-clamp-1">
                        {item.resultado || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 italic">
                        {item.conclusao}
                      </p>
                    </td>

                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <Badge
                        className={`text-[10px] ${
                          item.status === 'Concluído'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : item.status === 'Cancelado'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                        }`}
                      >
                        {item.status || 'Em andamento'}
                      </Badge>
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
                {editingRecord ? 'Editar Teste' : 'Novo Teste de Performance'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba TESTES da planilha Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">ID Teste</label>
                  <Input
                    placeholder="Ex: T-01"
                    value={formData.id_teste}
                    onChange={(e) => setFormData({ ...formData, id_teste: e.target.value })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Data Criação</label>
                  <Input
                    type="date"
                    value={formData.data_criacao}
                    onChange={(e) => setFormData({ ...formData, data_criacao: e.target.value })}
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
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Tipo de Teste</label>
                  <Select
                    value={formData.tipo}
                    onValueChange={(val) => setFormData({ ...formData, tipo: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONFIG_TIPOS_TESTE.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Status</label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) => setFormData({ ...formData, status: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Em andamento" className="text-xs">
                        Em andamento
                      </SelectItem>
                      <SelectItem value="Concluído" className="text-xs">
                        Concluído
                      </SelectItem>
                      <SelectItem value="Cancelado" className="text-xs">
                        Cancelado
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Hipótese *</label>
                <Textarea
                  required
                  placeholder="Se mudarmos X, esperamos que a métrica Y melhore em Z% porque…"
                  value={formData.hipotese}
                  onChange={(e) => setFormData({ ...formData, hipotese: e.target.value })}
                  className="text-xs min-h-[50px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Variável Alterada</label>
                  <Input
                    placeholder="Ex: Gancho do vídeo / Headline da LP"
                    value={formData.variavel_alterada}
                    onChange={(e) =>
                      setFormData({ ...formData, variavel_alterada: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Métrica Primária</label>
                  <Input
                    placeholder="Ex: CPL, CTR link, Custo/conversa"
                    value={formData.metrica_primaria}
                    onChange={(e) => setFormData({ ...formData, metrica_primaria: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Baseline → Meta</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Input
                      placeholder="Base (Ex: R$25)"
                      value={formData.baseline}
                      onChange={(e) => setFormData({ ...formData, baseline: e.target.value })}
                      className="h-8 text-xs"
                    />
                    <Input
                      placeholder="Meta (Ex: R$18)"
                      value={formData.meta}
                      onChange={(e) => setFormData({ ...formData, meta: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Início do Teste</label>
                  <Input
                    type="date"
                    value={formData.data_inicio}
                    onChange={(e) => setFormData({ ...formData, data_inicio: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Fim do Teste</label>
                  <Input
                    type="date"
                    value={formData.data_fim}
                    onChange={(e) => setFormData({ ...formData, data_fim: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Resultado</label>
                  <Input
                    placeholder="Ex: CPL caiu para R$17,30 (+30% conversão)"
                    value={formData.resultado}
                    onChange={(e) => setFormData({ ...formData, resultado: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Próximo Passo</label>
                  <Input
                    placeholder="Ex: Escalar criativo vencedor e pausar versão B"
                    value={formData.proximo_passo}
                    onChange={(e) => setFormData({ ...formData, proximo_passo: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Conclusão & Aprendizado</label>
                <Textarea
                  placeholder="Conclusão objetiva do teste"
                  value={formData.conclusao}
                  onChange={(e) => setFormData({ ...formData, conclusao: e.target.value })}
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
                {isSaving ? 'Salvando…' : editingRecord ? 'Atualizar Teste' : 'Salvar Teste'}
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
              Excluir Teste
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover o teste{' '}
              <strong>"{recordToDelete?.id_teste}"</strong>?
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
