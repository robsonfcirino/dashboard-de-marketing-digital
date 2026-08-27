import { useState, useEffect } from 'react'
import { Target, Plus, Pencil, Trash2, TrendingUp, AlertCircle, HelpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { metasService } from '@/services/marketing'
import type { MetaRecord, PlatformType } from '@/types'
import { formatCurrencyBRL } from '@/lib/excel/formatters'
import { useRealtime } from '@/hooks/use-realtime'

export default function Metas() {
  const [metas, setMetas] = useState<MetaRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformType | 'all'>('all')

  // Modal create/edit
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMeta, setEditingMeta] = useState<MetaRecord | null>(null)
  const [metaToDelete, setMetaToDelete] = useState<MetaRecord | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    plataforma: 'meta' as PlatformType,
    objetivo_tipo: '',
    metrica_principal: '',
    meta_valor: '',
    unidade: 'R$',
    observacao: '',
  })

  const loadMetas = async () => {
    try {
      const data = await metasService.getAll()
      setMetas(data)
    } catch (err) {
      console.error('Erro ao carregar metas:', err)
      toast.error('Erro ao carregar lista de metas.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadMetas()
  }, [])

  useRealtime('metas', () => loadMetas())

  const openCreateModal = () => {
    setEditingMeta(null)
    setFormData({
      plataforma: 'meta',
      objetivo_tipo: 'Cadastro',
      metrica_principal: 'CPL',
      meta_valor: '20',
      unidade: 'R$',
      observacao: 'Meta de referência Angelus',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: MetaRecord) => {
    setEditingMeta(item)
    setFormData({
      plataforma: item.plataforma,
      objetivo_tipo: item.objetivo_tipo,
      metrica_principal: item.metrica_principal,
      meta_valor: String(item.meta_valor),
      unidade: item.unidade || 'R$',
      observacao: item.observacao || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.objetivo_tipo.trim() || !formData.metrica_principal.trim()) {
      toast.error('Preencha os campos obrigatórios.')
      return
    }

    const valorNum = parseFloat(formData.meta_valor.replace(',', '.'))
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error('Informe um valor de meta válido.')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        plataforma: formData.plataforma,
        objetivo_tipo: formData.objetivo_tipo.trim(),
        metrica_principal: formData.metrica_principal.trim(),
        meta_valor: valorNum,
        unidade: formData.unidade.trim() || 'R$',
        observacao: formData.observacao.trim(),
      }

      if (editingMeta) {
        await metasService.update(editingMeta.id, payload)
        toast.success('Meta atualizada com sucesso!')
      } else {
        await metasService.create(payload)
        toast.success('Nova meta cadastrada com sucesso!')
      }
      setIsModalOpen(false)
      loadMetas()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar meta.'
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!metaToDelete) return
    try {
      await metasService.delete(metaToDelete.id)
      toast.success('Meta removida com sucesso.')
      setMetaToDelete(null)
      loadMetas()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir meta.'
      toast.error(msg)
    }
  }

  const filteredMetas = metas.filter((m) => {
    if (selectedPlatform === 'all') return true
    return m.plataforma === selectedPlatform
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-600/30">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Metas por Objetivo e Tipo de Campanha
            </h2>
            <p className="text-xs text-slate-500">
              Configuração de alvos baseada na aba <strong>METAS_OBJETIVOS</strong> da planilha
              Angelus.
            </p>
          </div>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Nova Meta
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setSelectedPlatform('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPlatform === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas as Plataformas ({metas.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlatform('meta')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPlatform === 'meta'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Meta Ads ({metas.filter((m) => m.plataforma === 'meta').length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlatform('google')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPlatform === 'google'
                ? 'bg-amber-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Google Ads ({metas.filter((m) => m.plataforma === 'google').length})
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <strong>{filteredMetas.length}</strong> metas configuradas
        </p>
      </div>

      {/* Grid of Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMetas.map((item) => (
          <Card
            key={item.id}
            className="border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  className={`text-[10px] font-bold px-2 py-0.5 ${
                    item.plataforma === 'meta'
                      ? 'bg-blue-100 text-blue-700 border-blue-200'
                      : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}
                >
                  {item.plataforma === 'meta' ? 'Meta Ads' : 'Google Ads'}
                </Badge>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditModal(item)}
                    className="h-7 w-7 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMetaToDelete(item)}
                    className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900">{item.objetivo_tipo}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Métrica avaliada:{' '}
                  <strong className="text-slate-700">{item.metrica_principal}</strong>
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-500">Meta Inicial</span>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {item.unidade === 'R$'
                    ? formatCurrencyBRL(item.meta_valor)
                    : `${item.meta_valor}${item.unidade}`}
                </span>
              </div>

              {item.observacao && (
                <p className="text-[11px] text-slate-500 italic border-t border-slate-100 pt-2.5">
                  "{item.observacao}"
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modal Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingMeta ? 'Editar Meta' : 'Nova Meta de Performance'}</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Campos correspondentes à aba METAS_OBJETIVOS do modelo Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Plataforma</label>
                <Select
                  value={formData.plataforma}
                  onValueChange={(val: PlatformType) =>
                    setFormData({ ...formData, plataforma: val })
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Selecione a plataforma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="meta" className="text-xs">
                      Meta Ads (Objetivos de mídia)
                    </SelectItem>
                    <SelectItem value="google" className="text-xs">
                      Google Ads (Tipos de campanha)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">
                  Objetivo / Tipo de Campanha *
                </label>
                <Input
                  required
                  placeholder="Ex: Alcance, Cadastro, WhatsApp, Pesquisa, Performance Max"
                  value={formData.objetivo_tipo}
                  onChange={(e) => setFormData({ ...formData, objetivo_tipo: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Métrica Principal *</label>
                  <Input
                    required
                    placeholder="Ex: CPM, CPL, Custo por conversa"
                    value={formData.metrica_principal}
                    onChange={(e) =>
                      setFormData({ ...formData, metrica_principal: e.target.value })
                    }
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Meta Inicial (Valor) *</label>
                  <Input
                    required
                    type="number"
                    step="0.01"
                    placeholder="Ex: 35 ou 20"
                    value={formData.meta_valor}
                    onChange={(e) => setFormData({ ...formData, meta_valor: e.target.value })}
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Unidade</label>
                <Input
                  placeholder="R$, %, etc."
                  value={formData.unidade}
                  onChange={(e) => setFormData({ ...formData, unidade: e.target.value })}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Observação</label>
                <Input
                  placeholder="Ex: Chegada efetiva à LP, Distribuição, etc."
                  value={formData.observacao}
                  onChange={(e) => setFormData({ ...formData, observacao: e.target.value })}
                  className="h-9 text-xs"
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
                {isSaving ? 'Salvando…' : editingMeta ? 'Atualizar' : 'Salvar Meta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!metaToDelete} onOpenChange={(open) => !open && setMetaToDelete(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-rose-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Excluir Meta
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover a meta para{' '}
              <strong>"{metaToDelete?.objetivo_tipo}"</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMetaToDelete(null)}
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
