import { ChevronDown, ChevronUp, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { useState } from 'react';
import type { BudgetSummary } from '../types/casasync';
import { formatBRL } from '../utils/currency';

interface BudgetBarProps {
  budget: BudgetSummary;
}

export function BudgetBar({ budget }: BudgetBarProps) {
  const [expanded, setExpanded] = useState(true);

  if (budget.basico.itemCount === 0 && budget.luxo.itemCount === 0) {
    return null;
  }

  return (
    <section
      aria-label="Resumo financeiro"
      className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
            <Wallet className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-baseline gap-1.5 text-xs sm:text-sm">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {formatBRL(budget.totalSpent, true)}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                gastos de {formatBRL(budget.totalPlanned, true)} planejados
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {budget.unpricedActiveCount > 0 && (
            <span className="hidden rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block dark:bg-slate-800 dark:text-slate-400">
              {budget.unpricedActiveCount}{' '}
              {budget.unpricedActiveCount === 1 ? 'item sem preço' : 'itens sem preço'}
            </span>
          )}
          <span className="rounded-full bg-teal-600/10 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
            {budget.totalProgressPercent}%
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-expanded={expanded}
            aria-label={expanded ? 'Recolher detalhes do orçamento' : 'Expandir detalhes do orçamento'}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Overall bar */}
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
          style={{ width: `${budget.totalProgressPercent}%` }}
        />
      </div>

      {expanded && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {/* Básicos */}
          <div className="rounded-xl border border-emerald-200/70 bg-white/80 p-2.5 dark:border-emerald-900/50 dark:bg-slate-950/50">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Essenciais / Básicos
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {budget.basico.purchasedCount}/{budget.basico.itemCount} itens
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {formatBRL(budget.basico.spent, true)}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                de {formatBRL(budget.basico.planned, true)} ({budget.basico.progressPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${budget.basico.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Luxos */}
          <div className="rounded-xl border border-amber-200/70 bg-white/80 p-2.5 dark:border-amber-900/50 dark:bg-slate-950/50">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Desejos / Luxos
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {budget.luxo.purchasedCount}/{budget.luxo.itemCount} itens
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {formatBRL(budget.luxo.spent, true)}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                de {formatBRL(budget.luxo.planned, true)} ({budget.luxo.progressPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{ width: `${budget.luxo.progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
