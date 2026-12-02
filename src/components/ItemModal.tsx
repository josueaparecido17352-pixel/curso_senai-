import { Minus, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { NewShoppingItemInput } from '../hooks/useRealtimeShoppingList';
import type { Category, HouseholdNames, ItemStatus, Priority, ShoppingItem } from '../types/casasync';
import { formatPriceInput, parsePriceInput } from '../utils/currency';

interface ItemModalProps {
  isOpen: boolean;
  editingItem: ShoppingItem | null;
  categories: Category[];
  names: HouseholdNames;
  actorName: string;
  defaultCategory?: string;
  onClose: () => void;
  onSave: (data: NewShoppingItemInput, editingId?: string) => void;
  onOpenNewCategory: () => void;
}

export function ItemModal({
  isOpen,
  editingItem,
  categories,
  names,
  actorName,
  defaultCategory,
  onClose,
  onSave,
  onOpenNewCategory,
}: ItemModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tier, setTier] = useState<Priority>('basico');
  const [status, setStatus] = useState<ItemStatus>('pendente');
  const [assignedTo, setAssignedTo] = useState<string>(actorName);
  const [quantity, setQuantity] = useState(1);
  const [estimatedRaw, setEstimatedRaw] = useState('');
  const [actualRaw, setActualRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [link, setLink] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setTier(editingItem.tier);
      setStatus(editingItem.is_purchased ? 'comprado' : editingItem.status);
      setAssignedTo(editingItem.assigned_to ?? '');
      setQuantity(Math.max(1, editingItem.quantity || 1));
      setEstimatedRaw(formatPriceInput(editingItem.estimated_price ?? undefined));
      setActualRaw(formatPriceInput(editingItem.actual_price ?? undefined));
      setNotes(editingItem.notes ?? '');
      setLink(editingItem.link ?? '');
    } else {
      setTitle('');
      setCategory(defaultCategory || categories[0]?.name || 'Cozinha');
      setTier('basico');
      setStatus('pendente');
      setAssignedTo(actorName);
      setQuantity(1);
      setEstimatedRaw('');
      setActualRaw('');
      setNotes('');
      setLink('');
    }
  }, [isOpen, editingItem, categories, defaultCategory, actorName]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave(
      {
        title: title.trim(),
        category: category || categories[0]?.name || 'Cozinha',
        tier,
        status,
        assigned_to: assignedTo.trim() || null,
        quantity,
        estimated_price: parsePriceInput(estimatedRaw) ?? null,
        actual_price: parsePriceInput(actualRaw) ?? null,
        notes: notes.trim() || null,
        link: link.trim() || null,
      },
      editingItem?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 id="item-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            {editingItem ? 'Editar item' : 'Adicionar novo item'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nome do item *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Jogo de toalhas, Air Fryer, Panela de pressão..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Prioridade
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTier('basico')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  tier === 'basico'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Essencial / Básico
              </button>
              <button
                type="button"
                onClick={() => setTier('luxo')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  tier === 'luxo'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 ring-1 ring-amber-500 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                Desejo / Luxo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Categoria
                </label>
                <button
                  type="button"
                  onClick={onOpenNewCategory}
                  className="text-[11px] font-semibold text-teal-600 hover:underline dark:text-teal-400"
                >
                  + Nova categoria
                </button>
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Quantidade
              </span>
              <div className="mt-1.5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Aumentar quantidade"
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="pendente">Pendente</option>
                <option value="pesquisando">Pesquisando Preço</option>
                <option value="comprado">Comprado</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Responsável
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value={names.meName}>{names.meName}</option>
                <option value={names.partnerName}>{names.partnerName}</option>
                <option value="Ambos">Ambos</option>
                <option value="">Sem responsável</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Preço estimado (unit. R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={estimatedRaw}
                onChange={(e) => setEstimatedRaw(e.target.value)}
                placeholder="Ex: 249,90"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Preço real / pago (unit. R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={actualRaw}
                onChange={(e) => setActualRaw(e.target.value)}
                placeholder="Opcional"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Observações (opcional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Voltagem, cor, tamanho..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Link do produto (opcional)
              </label>
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.98] dark:bg-teal-500 dark:hover:bg-teal-600"
            >
              {editingItem ? 'Salvar alterações' : 'Adicionar à lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
