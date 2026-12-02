import {
  Check,
  Circle,
  ExternalLink,
  Pencil,
  SearchCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { Category, HouseholdNames, ItemStatus, ShoppingItem } from '../types/casasync';
import { formatBRL } from '../utils/currency';
import { CATEGORY_COLOR_STYLES, CategoryIcon } from './CategoryIcon';

interface ItemCardProps {
  item: ShoppingItem;
  category?: Category;
  names: HouseholdNames;
  onCycleStatus: (id: string) => void;
  onCycleAssignee: (id: string) => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (id: string) => void;
}

const STATUS_META: Record<ItemStatus, { label: string; badgeClass: string }> = {
  pendente: {
    label: 'Pendente',
    badgeClass:
      'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  pesquisando: {
    label: 'Pesquisando Preço',
    badgeClass:
      'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
  },
  comprado: {
    label: 'Comprado',
    badgeClass:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
  },
};

export function ItemCard({
  item,
  category,
  names,
  onCycleStatus,
  onCycleAssignee,
  onEdit,
  onDelete,
}: ItemCardProps) {
  const isDone = item.is_purchased || item.status === 'comprado';
  const effectiveStatus: ItemStatus = isDone ? 'comprado' : item.status;
  const statusMeta = STATUS_META[effectiveStatus];
  const catStyle = category
    ? CATEGORY_COLOR_STYLES[category.color] ?? CATEGORY_COLOR_STYLES.slate
    : CATEGORY_COLOR_STYLES.slate;

  const qty = Math.max(1, item.quantity || 1);
  const unitPrice = isDone
    ? item.actual_price ?? item.estimated_price
    : item.estimated_price ?? item.actual_price;
  const totalDisplayPrice =
    unitPrice !== null && unitPrice !== undefined ? unitPrice * qty : undefined;

  const renderAssigneePill = () => {
    const assigned = item.assigned_to?.trim();
    if (!assigned) {
      return (
        <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
          <User className="h-3.5 w-3.5" />
          <span>Atribuir</span>
        </span>
      );
    }

    if (assigned.toLowerCase() === 'ambos') {
      return (
        <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300">
          <Users className="h-3.5 w-3.5" />
          <span>Ambos</span>
        </span>
      );
    }

    const isPartner = assigned.toLowerCase() === names.partnerName.toLowerCase();
    const initial = assigned.charAt(0).toUpperCase() || '?';

    return (
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${
            isPartner ? 'bg-indigo-500' : 'bg-teal-600'
          }`}
        >
          {initial}
        </span>
        <span className="max-w-[84px] truncate">{assigned}</span>
      </span>
    );
  };

  return (
    <article
      className={`group relative rounded-2xl border p-3.5 transition-all sm:p-4 ${
        isDone
          ? 'border-slate-200/70 bg-slate-50/70 opacity-80 dark:border-slate-800/70 dark:bg-slate-900/40'
          : 'border-slate-200 bg-white shadow-2xs hover:border-teal-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Optimistic Status Toggle Button */}
        <button
          type="button"
          onClick={() => onCycleStatus(item.id)}
          title={`Status atual: ${statusMeta.label}. Clique para avançar.`}
          aria-label={`Alterar status de ${item.title} (atual: ${statusMeta.label})`}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
            effectiveStatus === 'comprado'
              ? 'bg-emerald-500 text-white shadow-xs'
              : effectiveStatus === 'pesquisando'
                ? 'bg-sky-100 text-sky-600 ring-2 ring-sky-400/50 dark:bg-sky-950 dark:text-sky-300'
                : 'border-2 border-slate-300 text-transparent hover:border-teal-500 dark:border-slate-600 dark:hover:border-teal-400'
          }`}
        >
          {effectiveStatus === 'comprado' ? (
            <Check className="h-4 w-4 stroke-[2.75]" />
          ) : effectiveStatus === 'pesquisando' ? (
            <SearchCode className="h-4 w-4" />
          ) : (
            <Circle className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3
                  className={`text-sm font-semibold sm:text-[15px] ${
                    isDone
                      ? 'text-slate-500 line-through dark:text-slate-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {item.title}
                </h3>
                {qty > 1 && (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {qty}x
                  </span>
                )}
              </div>

              {item.notes && (
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.notes}
                </p>
              )}
            </div>

            {/* Price Summary */}
            {totalDisplayPrice !== undefined && (
              <div className="text-right">
                <span
                  className={`inline-block rounded-lg px-2 py-0.5 text-xs font-bold ${
                    isDone
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isDone ? 'Pago ' : 'Est. '}
                  {formatBRL(totalDisplayPrice)}
                </span>
              </div>
            )}
          </div>

          {/* Badges & Collaboration Controls */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Priority Flag */}
              {item.tier === 'basico' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 ring-inset dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
                  <ShieldCheck className="h-3 w-3" />
                  Essencial
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80 ring-inset dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
                  <Sparkles className="h-3 w-3" />
                  Luxo
                </span>
              )}

              {/* Category Badge */}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${catStyle.badge}`}
              >
                {category && <CategoryIcon name={category.icon} className="h-3 w-3" />}
                {item.category}
              </span>

              {/* Clickable Status Pill */}
              <button
                type="button"
                onClick={() => onCycleStatus(item.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset transition hover:opacity-85 ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </button>

              {item.link && (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-teal-700 transition hover:bg-teal-50 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-950"
                >
                  <ExternalLink className="h-3 w-3" />
                  Link
                </a>
              )}
            </div>

            {/* Assignee + Actions */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onCycleAssignee(item.id)}
                title="Clique para alternar o responsável"
                aria-label={`Alternar responsável de ${item.title}`}
                className="inline-flex min-h-[32px] items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-teal-700"
              >
                {renderAssigneePill()}
              </button>

              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Editar ${item.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Remover ${item.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
