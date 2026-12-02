import {
  Bath,
  BedDouble,
  Flame,
  Heart,
  Lamp,
  ShoppingBag,
  Sofa,
  Sparkles,
  Tv,
  Utensils,
  Wrench,
} from 'lucide-react';
import type { CategoryColor, CategoryIconName } from '../types/casasync';

export const CATEGORY_ICON_OPTIONS: { value: CategoryIconName; label: string }[] = [
  { value: 'utensils', label: 'Cozinha' },
  { value: 'sparkles', label: 'Limpeza' },
  { value: 'bed', label: 'Cama/Banho' },
  { value: 'wrench', label: 'Serviço' },
  { value: 'flame', label: 'Churrasco' },
  { value: 'lamp', label: 'Decoração' },
  { value: 'sofa', label: 'Sala' },
  { value: 'bath', label: 'Banho' },
  { value: 'tv', label: 'Eletrônicos' },
  { value: 'shopping-bag', label: 'Compras' },
  { value: 'heart', label: 'Enxoval' },
];

export const CATEGORY_COLOR_STYLES: Record<
  CategoryColor,
  { badge: string; dot: string; activePill: string; label: string }
> = {
  teal: {
    badge: 'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800',
    dot: 'bg-teal-500',
    activePill: 'bg-teal-600 text-white border-teal-600 dark:bg-teal-500 dark:border-teal-500',
    label: 'Verde-água',
  },
  sky: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
    dot: 'bg-sky-500',
    activePill: 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500',
    label: 'Azul',
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800',
    dot: 'bg-indigo-500',
    activePill: 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500',
    label: 'Índigo',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
    dot: 'bg-amber-500',
    activePill: 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500',
    label: 'Âmbar',
  },
  rose: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800',
    dot: 'bg-rose-500',
    activePill: 'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500',
    label: 'Rosa',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
    dot: 'bg-emerald-500',
    activePill: 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500',
    label: 'Esmeralda',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800',
    dot: 'bg-violet-500',
    activePill: 'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:border-violet-500',
    label: 'Violeta',
  },
  slate: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    dot: 'bg-slate-500',
    activePill: 'bg-slate-700 text-white border-slate-700 dark:bg-slate-600 dark:border-slate-600',
    label: 'Neutro',
  },
};

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export function CategoryIcon({ name, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (name) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'bed':
      return <BedDouble className={className} />;
    case 'sofa':
      return <Sofa className={className} />;
    case 'bath':
      return <Bath className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'lamp':
      return <Lamp className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shopping-bag':
    default:
      return <ShoppingBag className={className} />;
  }
}
