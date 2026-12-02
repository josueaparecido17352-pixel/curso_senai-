import { Database, KeyRound, Mail, Terminal } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AuthStateStatus } from '../hooks/useSupabaseSession';

interface SupabaseSetupCardProps {
  authStatus: AuthStateStatus;
  authError: string | null;
  onSendMagicLink: (email: string) => Promise<{ ok: boolean; message: string }>;
}

export function SupabaseSetupCard({
  authStatus,
  authError,
  onSendMagicLink,
}: SupabaseSetupCardProps) {
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const res = await onSendMagicLink(email);
    setFeedback(res.message);
  };

  if (authStatus === 'needs_magic_link') {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-900/60 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Entre com Magic Link para acessar a lista
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {authError}
            </p>
          </div>
        </div>

        <form onSubmit={handleMagicLink} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Digite seu e-mail..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500"
          >
            Enviar Magic Link
          </button>
        </form>
        {feedback && <p className="mt-2 text-xs font-medium text-teal-600 dark:text-teal-400">{feedback}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-300">
          <Database className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {authStatus === 'error' ? 'Erro na conexão com o Supabase' : 'Conecte seu projeto Supabase'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {authError ||
              'Preencha as chaves no arquivo .env.local e execute a migration SQL para ativar a sincronização em tempo real.'}
          </p>
        </div>
      </div>

      <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <li className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          <span>
            Preencha <code>NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> e <code>SUPABASE_SECRET_KEY</code> no
            arquivo <code>.env.local</code> e reinicie o servidor Vite.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          <span>
            Execute o script <code>supabase/migrations/001_init.sql</code> no SQL Editor do
            Supabase e habilite <strong>Anonymous Sign-Ins</strong> em{' '}
            <em>Authentication → Providers</em>.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          <span>
            (Opcional) Rode <code>npm run seed</code> para popular a sala <code>CASA-DEMO</code> com
            as 6 categorias iniciais.
          </span>
        </li>
      </ol>
    </div>
  );
}
