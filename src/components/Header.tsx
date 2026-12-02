import {
  CheckCircle2,
  Home,
  ListPlus,
  Moon,
  Radio,
  Sun,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react';
import type { RealtimeConnectionStatus } from '../hooks/useRealtimeShoppingList';
import type { ThemeMode } from '../hooks/useTheme';
import type { BudgetSummary, HouseholdNames, MemberRole, PresencePeer } from '../types/casasync';
import { BudgetBar } from './BudgetBar';

interface HeaderProps {
  shareCode: string;
  activeRole: MemberRole;
  names: HouseholdNames;
  peers: PresencePeer[];
  budget: BudgetSummary;
  theme: ThemeMode;
  hasItems: boolean;
  realtimeStatus: RealtimeConnectionStatus;
  onToggleTheme: () => void;
  onSwitchRole: (role: MemberRole) => void;
  onOpenInvite: () => void;
  onLoadStarterChecklist: () => void;
}

export function Header({
  shareCode,
  activeRole,
  names,
  peers,
  budget,
  theme,
  hasItems,
  realtimeStatus,
  onToggleTheme,
  onSwitchRole,
  onOpenInvite,
  onLoadStarterChecklist,
}: HeaderProps) {
  const totalOnline = peers.length + 1;

  const renderConnectionBadge = () => {
    if (realtimeStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
          <WifiOff className="h-3 w-3" />
          Erro Realtime
        </span>
      );
    }

    if (realtimeStatus === 'subscribed') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
          <Radio className="h-3 w-3 animate-pulse" />
          {peers.length > 0 ? `${totalOnline} online agora` : 'Supabase Realtime'}
        </span>
      );
    }

    if (realtimeStatus === 'connecting') {
      return (
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
          Conectando...
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
        <CheckCircle2 className="h-3 w-3 text-teal-600 dark:text-teal-400" />
        Supabase
      </span>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-950/90">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand + Room & Live Status */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  CasaSync
                </h1>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {shareCode}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                  {names.householdName}
                </span>
                <span>•</span>
                {renderConnectionBadge()}
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Identity Switcher */}
            <div
              role="group"
              aria-label="Selecionar quem está editando"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => onSwitchRole('me')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeRole === 'me'
                    ? 'bg-white text-teal-700 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                <span className="max-w-[70px] truncate">{names.meName}</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('partner')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeRole === 'partner'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                <span className="max-w-[80px] truncate">{names.partnerName}</span>
              </button>
            </div>

            {hasItems && (
              <button
                type="button"
                onClick={onLoadStarterChecklist}
                title="Carregar itens do checklist inicial que ainda não estão na lista"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 md:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ListPlus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Checklist Inicial
              </button>
            )}

            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700 active:scale-[0.98] dark:bg-teal-500 dark:hover:bg-teal-600"
            >
              {peers.length > 0 ? <Users className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              <span className="hidden sm:inline">Convidar / Sala</span>
              <span className="sm:hidden">Sala</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <BudgetBar budget={budget} />
      </div>
    </header>
  );
}
