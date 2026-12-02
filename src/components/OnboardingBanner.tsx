import { ListChecks, Plus, Sparkles } from 'lucide-react';

interface OnboardingBannerProps {
  onLoadChecklist: () => void;
  onAddManual: () => void;
}

export function OnboardingBanner({ onLoadChecklist, onAddManual }: OnboardingBannerProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
        <ListChecks className="h-7 w-7" />
      </div>

      <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
        Comecem o enxoval da casa sem atritos
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Organize itens por cômodo, separe <strong>Essenciais (Básicos)</strong> de{' '}
        <strong>Desejos (Luxos)</strong>, divida responsáveis e acompanhe o orçamento em tempo real.
      </p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onLoadChecklist}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.98] sm:w-auto dark:bg-teal-500 dark:hover:bg-teal-600"
        >
          <Sparkles className="h-4 w-4" />
          Carregar Checklist Inicial de Casa
        </button>

        <button
          type="button"
          onClick={onAddManual}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Adicionar item manualmente
        </button>
      </div>
    </div>
  );
}
