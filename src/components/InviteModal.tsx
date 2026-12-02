import { Check, Copy, ExternalLink, LogIn, Mail, RefreshCw, Users, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { HouseholdNames, PresencePeer } from '../types/casasync';
import { buildInviteUrl, generateRoomCode } from '../utils/roomCode';

interface InviteModalProps {
  isOpen: boolean;
  shareCode: string;
  names: HouseholdNames;
  peers: PresencePeer[];
  onClose: () => void;
  onSwitchRoom: (code: string) => boolean;
  onUpdateNames: (patch: Partial<HouseholdNames>) => void;
  onSendMagicLink: (email: string) => Promise<{ ok: boolean; message: string }>;
}

export function InviteModal({
  isOpen,
  shareCode,
  names,
  peers,
  onClose,
  onSwitchRoom,
  onUpdateNames,
  onSendMagicLink,
}: InviteModalProps) {
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  const [householdName, setHouseholdName] = useState(names.householdName);
  const [meName, setMeName] = useState(names.meName);
  const [partnerName, setPartnerName] = useState(names.partnerName);

  const [magicEmail, setMagicEmail] = useState('');
  const [magicStatus, setMagicStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setHouseholdName(names.householdName);
    setMeName(names.meName);
    setPartnerName(names.partnerName);
    setJoinCode('');
    setJoinError('');
    setMagicStatus(null);
  }, [isOpen, names]);

  if (!isOpen) return null;

  const inviteUrl = buildInviteUrl(shareCode, 'partner');

  const handleCopy = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setJoinError('Digite o código da sala (ex: CASA-DEMO).');
      return;
    }
    const ok = onSwitchRoom(joinCode);
    if (ok) {
      onClose();
    } else {
      setJoinError('Código inválido.');
    }
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onUpdateNames({
      householdName: householdName.trim() || 'Nossa Casa',
      meName: meName.trim() || 'Eu',
      partnerName: partnerName.trim() || 'Parceiro(a)',
    });
    onClose();
  };

  const handleMagicLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!magicEmail.trim()) return;
    const res = await onSendMagicLink(magicEmail);
    setMagicStatus(res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <h2 id="invite-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              Sincronização Supabase &amp; Convite
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Invite Box */}
          <div className="rounded-2xl border border-teal-200/70 bg-teal-50/50 p-4 dark:border-teal-900/60 dark:bg-teal-950/30">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-teal-800 uppercase dark:text-teal-300">
                  Código da sala (share_code)
                </p>
                <p className="mt-0.5 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {shareCode}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(shareCode, 'code')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-300"
              >
                {copiedType === 'code' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar código
                  </>
                )}
              </button>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Link de convite para o(a) parceiro(a)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  aria-label="Link de convite"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(inviteUrl, 'link')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-500"
                >
                  {copiedType === 'link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedType === 'link' ? 'Copiado' : 'Copiar link'}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-teal-200/60 pt-3 dark:border-teal-900/50">
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {peers.length > 0
                  ? `${peers.length} outro dispositivo conectado via Realtime.`
                  : 'Compartilhe o link ou teste em outra aba.'}
              </span>
              <a
                href={inviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir 2ª aba (Parceiro)
              </a>
            </div>
          </div>

          {/* Join Another Room */}
          <form onSubmit={handleJoinSubmit} className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Entrar em outra sala por código (ex: CASA-DEMO)
              </label>
              <button
                type="button"
                onClick={() => {
                  const newCode = generateRoomCode();
                  onSwitchRoom(newCode);
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:underline dark:text-teal-400"
              >
                <RefreshCw className="h-3 w-3" />
                Criar nova sala
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                  setJoinError('');
                }}
                placeholder="Ex: CASA-DEMO"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <LogIn className="h-3.5 w-3.5" />
                Entrar
              </button>
            </div>
            {joinError && <p className="text-xs text-rose-600 dark:text-rose-400">{joinError}</p>}
          </form>

          {/* Couple Profile Names */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Personalizar nomes do casal
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nome da casa / lista
              </label>
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pessoa 1
                </label>
                <input
                  type="text"
                  value={meName}
                  onChange={(e) => setMeName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pessoa 2
                </label>
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                Salvar nomes
              </button>
            </div>
          </form>

          {/* Optional Magic Link Auth */}
          <form
            onSubmit={handleMagicLinkSubmit}
            className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Mail className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Vincular conta via Magic Link (opcional)
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={magicEmail}
                onChange={(e) => setMagicEmail(e.target.value)}
                placeholder="seu@email.com"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Enviar link
              </button>
            </div>
            {magicStatus && (
              <p className="text-xs text-teal-700 dark:text-teal-300">{magicStatus}</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
