import { FolderPlus, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import type {
  AssigneeFilter,
  Category,
  FilterState,
  HouseholdNames,
  PriorityFilter,
  ShoppingItem,
  StatusFilter,
} from '../types/casasync';
import { CATEGORY_COLOR_STYLES, CategoryIcon } from './CategoryIcon';

interface FilterBarProps {
  filters: FilterState;
  categories: Category[];
  items: ShoppingItem[];
  names: HouseholdNames;
  onChange: (next: Partial<FilterState>) => void;
  onOpenNewCategory: () => void;
}

export function FilterBar({
  filters,
  categories,
  items,
  names,
  onChange,
  onOpenNewCategory,
}: FilterBarProps) {
  const totalCount = items.length;
  const basicoCount = items.filter((i) => i.tier === 'basico').length;
  const luxoCount = items.filter((i) => i.tier === 'luxo').length;

  const priorityTabs: {
    value: PriorityFilter;
    label: string;
    count: number;
    icon?: 'basico' | 'luxo';
  }[] = [
    { value: 'all', label: 'Todos', count: totalCount },
    { value: 'basico', label: 'Essenciais (Básicos)', count: basicoCount, icon: 'basico' },
    { value: 'luxo', label: 'Desejos (Luxo)', count: luxoCount, icon: 'luxo' },
  ];

  return (
    <div className="space-y-3">
      {/* Top Priority Quick Filter + Search */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filtrar por prioridade"
          className="inline-flex w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs sm:w-auto dark:border-slate-800 dark:bg-slate-900"
        >
          {priorityTabs.map((tab) => {
            const active = filters.priority === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange({ priority: tab.value })}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition sm:flex-initial ${
                  active
                    ? tab.value === 'basico'
                      ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500'
                      : tab.value === 'luxo'
                        ? 'bg-amber-500 text-white shadow-xs dark:bg-amber-500'
                        : 'bg-slate-900 text-white shadow-xs dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon === 'basico' && <ShieldCheck className="h-3.5 w-3.5" />}
                {tab.icon === 'luxo' && <Sparkles className="h-3.5 w-3.5" />}
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? 'bg-white/20 text-current'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Secondary Selects */}
        <div className="flex flex-1 items-center gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => onChange({ search: e.target.value })}
              placeholder="Buscar item ou observação..."
              aria-label="Buscar itens"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChange({ search: '' })}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filtrar por status"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value as StatusFilter })}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Status: Todos</option>
            <option value="pendente">Pendente</option>
            <option value="pesquisando">Pesquisando</option>
            <option value="comprado">Comprado</option>
          </select>

          <select
            aria-label="Filtrar por responsável"
            value={filters.assignee}
            onChange={(e) => onChange({ assignee: e.target.value as AssigneeFilter })}
            className="hidden rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none sm:block dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Resp: Todos</option>
            <option value="me">{names.meName}</option>
            <option value="partner">{names.partnerName}</option>
            <option value="both">Ambos</option>
            <option value="unassigned">Sem dono</option>
          </select>
        </div>
      </div>

      {/* Category Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => onChange({ category: 'all' })}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
            filters.category === 'all'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
          }`}
        >
          Todas categorias ({totalCount})
        </button>

        {categories.map((cat) => {
          const active = filters.category === cat.name;
          const catCount = items.filter((i) => i.category === cat.name).length;
          const styles = CATEGORY_COLOR_STYLES[cat.color] ?? CATEGORY_COLOR_STYLES.slate;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange({ category: active ? 'all' : cat.name })}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? styles.activePill
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
              <span>{cat.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {catCount}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenNewCategory}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-teal-400 bg-teal-50/60 px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-100/80 dark:border-teal-700 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          Nova categoria
        </button>
      </div>
    </div>
  );
}
