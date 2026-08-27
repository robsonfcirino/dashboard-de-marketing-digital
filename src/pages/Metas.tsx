import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Upload,
  Sparkles,
  Info,
  AlertCircle,
  HelpCircle,
} from 'lucide-react'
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
  const navigate = useNavigate()
  const [metas, setMetas] = useState<MetaRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'meta' | 'google'>('all')

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMeta, setEditingMeta] = useState<MetaRecord | null>(null)
  const [formData, setFormData] = useState({
    plataforma: 'meta' as PlatformType,
    objetivo_tipo: '',
    metrica_principal: 'CPL',
    meta_valor: '',
    unidade: 'R$',
    observacao: '',
  })
  const [isSaving, setIsSaving] = useState(false)

  // Delete modal state
  const [metaToDelete, setMetaToDelete] = useState<MetaRecord | null>(null)

  const loadMetas = async () => {
    try {
      const data = await metasService.getAll()
      setMetas(data)
    } catch (err) {
      console.error('Erro ao carregar metas:', err)
      toast.error('Não foi possível carregar a tabela de metas.')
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
      objetivo_tipo: '',
      metrica_principal: 'CPL',
      meta_valor: '',
      unidade: 'R$',
      observacao: '',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (meta: MetaRecord) => {
    setEditingMeta(meta)
    setFormData({
      plataforma: meta.plataforma,
      objetivo_tipo: meta.objetivo_tipo,
      metrica_principal: meta.metrica_principal,
      meta_valor: String(meta.meta_valor),
      unidade: meta.unidade,
      observacao: meta.observacao || '',
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.objetivo_tipo.trim()) {
      toast.error('Informe o objetivo ou tipo de campanha.')
      return
    }

    const valorNum = parseFloat(formData.meta_valor.replace(',', '.'))
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error('Informe um valor de meta válido maior que zero.')
      return
    }

    setIsSaving(true)
    try {
      if (editingMeta) {
        await metasService.update(editingMeta.id, {
          plataforma: formData.plataforma,
          objetivo_tipo: formData.objetivo_tipo.trim(),
          metrica_principal: formData.metrica_principal.trim(),
          meta_valor: valorNum,
          unidade: formData.unidade,
          observacao: formData.observacao.trim(),
        })
        toast.success('Meta atualizada com sucesso!')
      } else {
        await metasService.create({
          plataforma: formData.plataforma,
          objetivo_tipo: formData.objetivo_tipo.trim(),
          metrica_principal: formData.metrica_principal.trim(),
          meta_valor: valorNum,
          unidade: formData.unidade,
          observacao: formData.observacao.trim(),
        })
        toast.success('Meta cadastrada com sucesso!')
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
      toast.success('Meta excluída com sucesso.')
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
      {/* Top Banner Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-600/30">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Metas por Objetivo e Tipo de Campanha
            </h2>
            <p className="text-xs text-slate-500">
              Defina as referências de custo (CPM, CPL, Custo por Conversa/Conversão) alinhadas ao
              modelo Angelus.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={openCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Nova Meta
          </Button>
        </div>
      </div>

      {/* Filter and Count Bar */}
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
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPlatform === 'meta'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-blue-300" />
            Meta Ads ({metas.filter((m) => m.plataforma === 'meta').length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlatform('google')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPlatform === 'google'
                ? 'bg-amber-500 text-white shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-200" />
            Google Ads ({metas.filter((m) => m.plataforma === 'google').length})
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <strong>{filteredMetas.length}</strong> metas configuradas
        </p>
      </div>

      {/* Metas Table */}
      {!isLoading && metas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-4">
            <Target className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Nenhuma meta cadastrada</h3>
          <p className="text-xs text-slate-500 max-w-md mt-1 mb-6">
            Você pode importar a planilha de referência da Angelus que contém a aba METAS_OBJETIVOS
            ou criar manualmente.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Button
              onClick={openCreateModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm"
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar primeira meta
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/importar')}
              className="border-slate-300"
            >
              <Upload className="mr-2 h-4 w-4" />
              Importar metas da planilha
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Plataforma</th>
                  <th className="py-3.5 px-4">Objetivo / Tipo de Campanha</th>
                  <th className="py-3.5 px-4">Métrica Principal</th>
                  <th className="py-3.5 px-4 text-right">Meta de Referência</th>
                  <th className="py-3.5 px-4">Observações</th>
                  <th className="py-3.5 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMetas.map((meta) => (
                  <tr key={meta.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        className={`text-[10px] ${
                          meta.plataforma === 'meta'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {meta.plataforma === 'meta' ? 'Meta Ads' : 'Google Ads'}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {meta.objetivo_tipo}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700">
                      <Badge
                        variant="secondary"
                        className="bg-slate-100 text-slate-700 text-[10px]"
                      >
                        {meta.metrica_principal}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 text-sm whitespace-nowrap">
                      {meta.unidade === 'R$'
                        ? formatCurrencyBRL(meta.meta_valor)
                        : `${meta.meta_valor} ${meta.unidade}`}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 max-w-sm">
                      {meta.observacao || '—'}
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(meta)}
                          className="h-8 w-8 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setMetaToDelete(meta)}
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
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingMeta ? 'Editar Meta de Performance' : 'Nova Meta de Performance'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Alinhe os valores de referência conforme a planilha de performance Angelus.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Platform */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Plataforma</label>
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
                      Meta Ads (Facebook / Instagram)
                    </SelectItem>
                    <SelectItem value="google" className="text-xs">
                      Google Ads (Search / Display / PMax)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Objetivo / Tipo */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {formData.plataforma === 'meta'
                    ? 'Objetivo da Campanha'
                    : 'Tipo de Campanha Google Ads'}
                </label>
                <Input
                  required
                  placeholder={
                    formData.plataforma === 'meta'
                      ? 'Ex: Alcance, Tráfego para LP, Cadastro, WhatsApp'
                      : 'Ex: Pesquisa, Display, Performance Max'
                  }
                  value={formData.objetivo_tipo}
                  onChange={(e) => setFormData({ ...formData, objetivo_tipo: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>

              {/* Métrica Principal & Valor */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Métrica Principal</label>
                  <Select
                    value={formData.metrica_principal}
                    onValueChange={(val) => setFormData({ ...formData, metrica_principal: val })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Métrica" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CPM" className="text-xs">
                        CPM (Custo por Mil)
                      </SelectItem>
                      <SelectItem value="CPL" className="text-xs">
                        CPL (Custo por Lead)
                      </SelectItem>
                      <SelectItem value="Custo por conversa" className="text-xs">
                        Custo por conversa (WhatsApp)
                      </SelectItem>
                      <SelectItem value="Custo por visualização LP" className="text-xs">
                        Custo por visualização LP
                      </SelectItem>
                      <SelectItem value="Custo por conversão" className="text-xs">
                        Custo por conversão (Google)
                      </SelectItem>
                      <SelectItem value="CPC médio" className="text-xs">
                        CPC médio
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Meta Valor (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="Ex: 35.00"
                    value={formData.meta_valor}
                    onChange={(e) => setFormData({ ...formData, meta_valor: e.target.value })}
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Observações */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Observações / Contexto
                </label>
                <Input
                  placeholder="Ex: Distribuição, chegada efetiva à landing page, etc."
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
                {isSaving ? 'Salvando…' : editingMeta ? 'Atualizar Meta' : 'Criar Meta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!metaToDelete} onOpenChange={(open) => !open && setMetaToDelete(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-rose-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Excluir Meta
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tem certeza de que deseja remover a meta para{' '}
              <strong>
                {metaToDelete?.plataforma === 'meta' ? 'Meta Ads' : 'Google Ads'} —{' '}
                {metaToDelete?.objetivo_tipo}
              </strong>
              ?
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
              Sim, Excluir Meta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
