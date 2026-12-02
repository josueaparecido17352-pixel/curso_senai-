import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { CategoryColor, CategoryIconName } from '../types/casasync';
import { CATEGORY_COLOR_STYLES, CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, icon: CategoryIconName, color: CategoryColor) => void;
}

const COLOR_KEYS: CategoryColor[] = [
  'teal',
  'sky',
  'indigo',
  'amber',
  'rose',
  'emerald',
  'violet',
  'slate',
];

export function CategoryModal({ isOpen, onClose, onCreate }: CategoryModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIconName>('sofa');
  const [color, setColor] = useState<CategoryColor>('teal');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim(), icon, color);
    setName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="w-full rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 id="category-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            Nova categoria
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nome da categoria *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Sala de Estar, Varanda, Lavanderia..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ícone
            </span>
            <div className="mt-1.5 grid grid-cols-5 gap-2">
              {CATEGORY_ICON_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  title={option.label}
                  onClick={() => setIcon(option.value)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-medium transition ${
                    icon === option.value
                      ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <CategoryIcon name={option.value} className="h-4 w-4" />
                  <span className="truncate px-1">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Cor
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {COLOR_KEYS.map((key) => {
                const style = CATEGORY_COLOR_STYLES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={style.label}
                    onClick={() => setColor(key)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                      color === key
                        ? 'scale-110 border-slate-900 dark:border-white'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span className={`h-5 w-5 rounded-full ${style.dot}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600"
            >
              Criar categoria
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
