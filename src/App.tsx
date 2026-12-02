import { Archive, FilterX, ListPlus, Loader2, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { CategoryModal } from './components/CategoryModal';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { InviteModal } from './components/InviteModal';
import { ItemCard } from './components/ItemCard';
import { ItemModal } from './components/ItemModal';
import { OnboardingBanner } from './components/OnboardingBanner';
import { SupabaseSetupCard } from './components/SupabaseSetupCard';
import { ToastContainer, type ToastNotification } from './components/Toast';
import {
  useRealtimeShoppingList,
  type NewShoppingItemInput,
} from './hooks/useRealtimeShoppingList';
import { useSupabaseSession } from './hooks/useSupabaseSession';
import { useTheme } from './hooks/useTheme';
import type { Category, CategoryColor, CategoryIconName, FilterState, Priority, ShoppingItem } from './types/casasync';
import { calculateBudgetSummary } from './utils/budget';
import {
  buildStarterChecklistInserts,
  DEFAULT_CATEGORIES,
  resolveCategoryMeta,
} from './utils/checklist';

const INITIAL_FILTERS: FilterState = {
  search: '',
  category: 'all',
  priority: 'all',
  status: 'all',
  assignee: 'all',
};

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [customCategoryMeta, setCustomCategoryMeta] = useState<
    Record<string, { icon: CategoryIconName; color: CategoryColor }>
  >({});

  const pushToast = useCallback(
    (message: string, kind: ToastNotification['kind'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const {
    shareCode,
    activeRole,
    names,
    actorName,
    partnerName,
    authStatus,
    authError,
    activeList,
    peers,
    switchRoom,
    switchRole,
    updateHouseholdNames,
    addCustomCategory,
    sendMagicLink,
  } = useSupabaseSession(pushToast);

  const {
    items,
    loading,
    realtimeStatus,
    addItem,
    updateItem,
    cycleItemStatus,
    cycleItemAssignee,
    deleteItem,
    insertBatchItems,
    clearPurchasedItems,
  } = useRealtimeShoppingList(activeList?.id ?? null, {
    actorName,
    partnerName,
    onRemoteChange: (summary) => pushToast(summary, 'sync'),
    onError: (errMsg) => pushToast(errMsg, 'info'),
  });

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTier, setQuickTier] = useState<Priority>('basico');
  const [quickCategory, setQuickCategory] = useState<string>('');

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Combina as 6 categorias padrão + categorias customizadas da lista + categorias vindas de itens
  const categories = useMemo<Category[]>(() => {
    const map = new Map<string, Category>();
    for (const preset of DEFAULT_CATEGORIES) {
      map.set(preset.name.toLowerCase(), preset);
    }

    const extraNames = [
      ...(activeList?.custom_categories ?? []),
      ...items.map((item) => item.category),
    ];

    for (const rawName of extraNames) {
      const trimmed = rawName.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!map.has(key)) {
        const meta = customCategoryMeta[key];
        map.set(key, resolveCategoryMeta(trimmed, meta?.icon, meta?.color));
      }
    }

    return Array.from(map.values());
  }, [activeList?.custom_categories, items, customCategoryMeta]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) {
      map.set(cat.name.toLowerCase(), cat);
    }
    return map;
  }, [categories]);

  const budget = useMemo(() => calculateBudgetSummary(items), [items]);

  const filteredItems = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return items
      .filter((item) => {
        if (filters.category !== 'all' && item.category !== filters.category) return false;
        if (filters.priority !== 'all' && item.tier !== filters.priority) return false;
        const effectiveStatus = item.is_purchased ? 'comprado' : item.status;
        if (filters.status !== 'all' && effectiveStatus !== filters.status) return false;

        if (filters.assignee !== 'all') {
          const assigned = item.assigned_to?.trim().toLowerCase() ?? '';
          if (filters.assignee === 'unassigned') {
            if (assigned !== '') return false;
          } else if (filters.assignee === 'me') {
            if (assigned !== names.meName.toLowerCase()) return false;
          } else if (filters.assignee === 'partner') {
            if (assigned !== names.partnerName.toLowerCase()) return false;
          } else if (filters.assignee === 'both') {
            if (assigned !== 'ambos') return false;
          }
        }

        if (query) {
          const matchTitle = item.title.toLowerCase().includes(query);
          const matchNotes = item.notes?.toLowerCase().includes(query) ?? false;
          const matchCat = item.category.toLowerCase().includes(query);
          if (!matchTitle && !matchNotes && !matchCat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const aDone = a.is_purchased || a.status === 'comprado' ? 1 : 0;
        const bDone = b.is_purchased || b.status === 'comprado' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;

        if (a.tier !== b.tier) {
          return a.tier === 'basico' ? -1 : 1;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [items, filters, names.meName, names.partnerName]);

  const pendingItems = useMemo(
    () => filteredItems.filter((item) => !item.is_purchased && item.status !== 'comprado'),
    [filteredItems]
  );
  const purchasedItems = useMemo(
    () => filteredItems.filter((item) => item.is_purchased || item.status === 'comprado'),
    [filteredItems]
  );

  const hasActiveFilters =
    filters.search !== '' ||
    filters.category !== 'all' ||
    filters.priority !== 'all' ||
    filters.status !== 'all' ||
    filters.assignee !== 'all';

  const handleFilterChange = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const effectiveQuickCategory =
    quickCategory ||
    (filters.category !== 'all' ? filters.category : categories[0]?.name || 'Cozinha');

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !activeList) return;

    const title = quickTitle.trim();
    setQuickTitle('');
    await addItem({
      title,
      category: effectiveQuickCategory,
      tier: quickTier,
      assigned_to: actorName,
    });
  };

  const handleSaveModalItem = async (data: NewShoppingItemInput, editingId?: string) => {
    if (editingId) {
      await updateItem(editingId, data);
    } else {
      await addItem(data);
    }
  };

  const handleLoadStarterChecklist = async () => {
    if (!activeList) return;
    const inserts = buildStarterChecklistInserts(activeList.id, items, actorName, partnerName);
    if (inserts.length === 0) {
      pushToast('Todos os itens das 6 categorias iniciais já estão na lista.', 'info');
      return;
    }
    const insertedCount = await insertBatchItems(inserts);
    if (insertedCount > 0) {
      pushToast(`${insertedCount} itens adicionados nas 6 categorias!`, 'success');
    }
  };

  const handleClearPurchased = async () => {
    const count = await clearPurchasedItems();
    if (count > 0) {
      pushToast(`${count} ${count === 1 ? 'item comprado removido' : 'itens comprados removidos'}.`, 'info');
    }
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditModal = (item: ShoppingItem) => {
    setEditingItem(item);
    setIsItemModalOpen(true);
  };

  const isReady = authStatus === 'authenticated' && Boolean(activeList);

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        shareCode={shareCode}
        activeRole={activeRole}
        names={names}
        peers={peers}
        budget={budget}
        theme={theme}
        hasItems={items.length > 0}
        realtimeStatus={realtimeStatus}
        onToggleTheme={toggleTheme}
        onSwitchRole={switchRole}
        onOpenInvite={() => setIsInviteModalOpen(true)}
        onLoadStarterChecklist={() => void handleLoadStarterChecklist()}
      />

      <main className="mx-auto max-w-5xl space-y-5 px-3 pt-4 sm:px-6 sm:pt-6">
        {authStatus === 'unconfigured' ||
        authStatus === 'needs_magic_link' ||
        authStatus === 'error' ? (
          <SupabaseSetupCard
            authStatus={authStatus}
            authError={authError}
            onSendMagicLink={sendMagicLink}
          />
        ) : !isReady ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Conectando ao Supabase e sincronizando lista {shareCode}...
            </p>
          </div>
        ) : (
          <>
            {/* Quick Add Bar */}
            <form
              onSubmit={(e) => void handleQuickAdd(e)}
              className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs sm:p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Adicionar item rápido (ex: Jogo de panelas)..."
                  aria-label="Nome do item rápido"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setQuickTier('basico')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        quickTier === 'basico'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Básico
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTier('luxo')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        quickTier === 'luxo'
                          ? 'bg-amber-500 text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Luxo
                    </button>
                  </div>

                  <select
                    aria-label="Categoria do item rápido"
                    value={effectiveQuickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                    className="max-w-[165px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={!quickTitle.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:hover:bg-teal-600"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenCreateModal}
                    className="hidden rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    + Detalhes
                  </button>
                </div>
              </div>
            </form>

            {/* Filters */}
            <FilterBar
              filters={filters}
              categories={categories}
              items={items}
              names={names}
              onChange={handleFilterChange}
              onOpenNewCategory={() => setIsCategoryModalOpen(true)}
            />

            {items.length > 0 && (
              <div className="flex items-center justify-between md:hidden">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {filteredItems.length} {filteredItems.length === 1 ? 'item exibido' : 'itens exibidos'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleLoadStarterChecklist()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-teal-300"
                >
                  <ListPlus className="h-3.5 w-3.5" />
                  Carregar Checklist Inicial
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-10 dark:border-slate-800 dark:bg-slate-900">
                <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
                <span className="ml-2.5 text-sm text-slate-600 dark:text-slate-300">
                  Carregando itens do Supabase...
                </span>
              </div>
            ) : items.length === 0 ? (
              <OnboardingBanner
                onLoadChecklist={() => void handleLoadStarterChecklist()}
                onAddManual={handleOpenCreateModal}
              />
            ) : filteredItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <FilterX className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Nenhum item encontrado com esses filtros
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tente alterar a prioridade, categoria ou termo de busca.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {pendingItems.length > 0 && (
                  <section aria-label="Itens a comprar" className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                        Na Lista ({pendingItems.length})
                      </h2>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Toque no círculo para avançar status
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {pendingItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          category={categoryMap.get(item.category.toLowerCase())}
                          names={names}
                          onCycleStatus={(id) => void cycleItemStatus(id)}
                          onCycleAssignee={(id) => void cycleItemAssignee(id)}
                          onEdit={handleOpenEditModal}
                          onDelete={(id) => void deleteItem(id)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {purchasedItems.length > 0 && (
                  <section aria-label="Itens comprados" className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-xs font-bold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                        Comprados ({purchasedItems.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => void handleClearPurchased()}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Limpar comprados
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {purchasedItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          category={categoryMap.get(item.category.toLowerCase())}
                          names={names}
                          onCycleStatus={(id) => void cycleItemStatus(id)}
                          onCycleAssignee={(id) => void cycleItemAssignee(id)}
                          onEdit={handleOpenEditModal}
                          onDelete={(id) => void deleteItem(id)}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {isReady && (
        <button
          type="button"
          onClick={handleOpenCreateModal}
          aria-label="Adicionar novo item detalhado"
          className="fixed right-4 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-teal-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-teal-700 active:scale-95 sm:hidden dark:bg-teal-500 dark:hover:bg-teal-600"
        >
          <Plus className="h-5 w-5" />
          Novo item
        </button>
      )}

      <ItemModal
        isOpen={isItemModalOpen}
        editingItem={editingItem}
        categories={categories}
        names={names}
        actorName={actorName}
        defaultCategory={filters.category !== 'all' ? filters.category : undefined}
        onClose={() => setIsItemModalOpen(false)}
        onSave={(data, id) => void handleSaveModalItem(data, id)}
        onOpenNewCategory={() => setIsCategoryModalOpen(true)}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onCreate={(name, icon, color) => {
          setCustomCategoryMeta((prev) => ({
            ...prev,
            [name.toLowerCase()]: { icon, color },
          }));
          setQuickCategory(name);
          void addCustomCategory(name);
        }}
      />

      <InviteModal
        isOpen={isInviteModalOpen}
        shareCode={shareCode}
        names={names}
        peers={peers}
        onClose={() => setIsInviteModalOpen(false)}
        onSwitchRoom={switchRoom}
        onUpdateNames={(patch) => void updateHouseholdNames(patch)}
        onSendMagicLink={sendMagicLink}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
