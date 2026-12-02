import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '../lib/supabase/client';
import type { ShoppingListRow } from '../lib/supabase/database.types';
import type { HouseholdNames, MemberRole, PresencePeer } from '../types/casasync';
import {
  normalizeRoomCode,
  persistActiveRole,
  persistActiveRoom,
  resolveInitialSession,
} from '../utils/roomCode';

export type AuthStateStatus =
  | 'unconfigured'
  | 'loading'
  | 'authenticated'
  | 'needs_magic_link'
  | 'error';

const NAMES_STORAGE_KEY = 'casasync:household-names';

function readStoredNames(): HouseholdNames {
  try {
    const raw = localStorage.getItem(NAMES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HouseholdNames>;
      return {
        householdName: parsed.householdName || 'Nossa Casa',
        meName: parsed.meName || 'Eu',
        partnerName: parsed.partnerName || 'Parceiro(a)',
      };
    }
  } catch {
    // Ignore
  }
  return { householdName: 'Nossa Casa', meName: 'Eu', partnerName: 'Parceiro(a)' };
}

export function useSupabaseSession(onNotify?: (msg: string, kind?: 'info' | 'success' | 'sync') => void) {
  const initialSession = useMemo(() => resolveInitialSession(), []);

  const [shareCode, setShareCode] = useState<string>(initialSession.roomCode);
  const [activeRole, setActiveRole] = useState<MemberRole>(initialSession.role);
  const [names, setNames] = useState<HouseholdNames>(readStoredNames);

  const [authStatus, setAuthStatus] = useState<AuthStateStatus>(() =>
    isSupabaseConfigured() ? 'loading' : 'unconfigured'
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [activeList, setActiveList] = useState<ShoppingListRow | null>(null);
  const [peers, setPeers] = useState<PresencePeer[]>([]);

  const actorName = activeRole === 'me' ? names.meName : names.partnerName;

  // 1. Inicializa sessão Auth (Anonymous Sign-In automático ou sessão existente)
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthStatus('unconfigured');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let mounted = true;

    const bootstrapAuth = async () => {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (sessionError) {
        setAuthError(sessionError.message);
        setAuthStatus('error');
        return;
      }

      if (session?.user) {
        setUser(session.user);
        setAuthStatus('authenticated');
        return;
      }

      // Tenta autenticação anônima sem fricção
      const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
      if (!mounted) return;

      if (anonError) {
        const msg = anonError.message.toLowerCase();
        if (msg.includes('anonymous') && msg.includes('disabled')) {
          setAuthStatus('needs_magic_link');
          setAuthError(
            'Anonymous Sign-Ins está desativado no painel do Supabase. Entre com Magic Link ou ative Anonymous Sign-Ins em Authentication > Providers.'
          );
        } else {
          setAuthStatus('error');
          setAuthError(anonError.message);
        }
        return;
      }

      if (anonData.user) {
        setUser(anonData.user);
        setAuthStatus('authenticated');
      }
    };

    void bootstrapAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        setAuthStatus('authenticated');
        setAuthError(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. Resolve / entra na lista colaborativa pelo share_code usando RPC segura
  useEffect(() => {
    if (authStatus !== 'authenticated' || !user) return;

    const supabase = getSupabaseBrowserClient();
    let cancelled = false;

    const joinList = async () => {
      const { data, error } = await supabase.rpc('join_list_by_share_code', {
        p_share_code: shareCode,
        p_display_name: actorName,
      });

      if (cancelled) return;

      if (error) {
        setAuthError(
          `Erro ao conectar à lista ${shareCode}: ${error.message}. Verifique se você rodou supabase/migrations/001_init.sql.`
        );
        return;
      }

      const listRow = data as ShoppingListRow;
      setActiveList(listRow);
      setNames((prev) => ({
        ...prev,
        householdName: listRow.name || prev.householdName,
      }));
    };

    void joinList();

    return () => {
      cancelled = true;
    };
  }, [authStatus, user, shareCode, actorName]);

  // 3. Realtime Presence (mostra quem do casal está online na sala) + escuta mudanças em shopping_lists
  useEffect(() => {
    if (authStatus !== 'authenticated' || !activeList) {
      setPeers([]);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const presenceChannel = supabase.channel(`presence:${activeList.id}`, {
      config: {
        presence: {
          key: `${user?.id ?? 'anon'}-${activeRole}`,
        },
      },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState<{
          id: string;
          name: string;
          role: MemberRole;
          onlineAt: string;
        }>();

        const connectedPeers: PresencePeer[] = [];
        for (const [key, presences] of Object.entries(state)) {
          if (key === `${user?.id ?? 'anon'}-${activeRole}`) continue;
          const latest = presences[0];
          if (latest) {
            connectedPeers.push({
              id: latest.id,
              name: latest.name,
              role: latest.role,
              onlineAt: latest.onlineAt,
            });
          }
        }
        setPeers(connectedPeers);
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shopping_lists',
          filter: `id=eq.${activeList.id}`,
        },
        (payload) => {
          const updated = payload.new as ShoppingListRow;
          setActiveList(updated);
          setNames((prev) => ({ ...prev, householdName: updated.name || prev.householdName }));
        }
      )
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            id: user?.id ?? 'anon',
            name: actorName,
            role: activeRole,
            onlineAt: new Date().toISOString(),
          });
        }
      });

    return () => {
      void supabase.removeChannel(presenceChannel);
    };
  }, [authStatus, activeList?.id, user?.id, actorName, activeRole]);

  const switchRoom = useCallback(
    (rawCode: string): boolean => {
      const normalized = normalizeRoomCode(rawCode);
      if (!normalized) return false;
      persistActiveRoom(normalized);
      setShareCode(normalized);
      onNotify?.(`Conectando à sala ${normalized}...`, 'info');
      return true;
    },
    [onNotify]
  );

  const switchRole = useCallback(
    (role: MemberRole) => {
      persistActiveRole(role);
      setActiveRole(role);
      const label = role === 'me' ? names.meName : names.partnerName;
      onNotify?.(`Atuando como "${label}"`, 'info');
    },
    [names.meName, names.partnerName, onNotify]
  );

  const updateHouseholdNames = useCallback(
    async (patch: Partial<HouseholdNames>) => {
      const next: HouseholdNames = { ...names, ...patch };
      setNames(next);
      try {
        localStorage.setItem(NAMES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }

      if (activeList && patch.householdName && isSupabaseConfigured()) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          .from('shopping_lists')
          .update({ name: patch.householdName.trim() || 'Nossa Casa' })
          .eq('id', activeList.id);
      }
      onNotify?.('Nomes atualizados!', 'success');
    },
    [names, activeList, onNotify]
  );

  const addCustomCategory = useCallback(
    async (categoryName: string): Promise<string | null> => {
      const trimmed = categoryName.trim();
      if (!trimmed || !activeList || !isSupabaseConfigured()) return null;

      const existing = activeList.custom_categories ?? [];
      if (existing.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return trimmed;
      }

      const nextCustom = [...existing, trimmed];
      setActiveList((prev) => (prev ? { ...prev, custom_categories: nextCustom } : prev));

      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from('shopping_lists')
        .update({ custom_categories: nextCustom })
        .eq('id', activeList.id);

      if (error) {
        onNotify?.(`Erro ao salvar categoria: ${error.message}`, 'info');
        return null;
      }

      onNotify?.(`Categoria "${trimmed}" adicionada!`, 'success');
      return trimmed;
    },
    [activeList, onNotify]
  );

  const sendMagicLink = useCallback(
    async (email: string): Promise<{ ok: boolean; message: string }> => {
      if (!isSupabaseConfigured()) {
        return { ok: false, message: 'Configure o .env.local primeiro.' };
      }
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: window.location.href,
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        message: 'Link mágico enviado! Verifique seu e-mail para entrar.',
      };
    },
    []
  );

  return {
    shareCode,
    activeRole,
    names,
    actorName,
    partnerName: activeRole === 'me' ? names.partnerName : names.meName,
    authStatus,
    authError,
    user,
    activeList,
    peers,
    switchRoom,
    switchRole,
    updateHouseholdNames,
    addCustomCategory,
    sendMagicLink,
  };
}
