// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRealtimeShoppingList } from '../hooks/useRealtimeShoppingList';
import type { ShoppingItemRow } from '../lib/supabase/database.types';

type PostgresHandler = (payload: {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Partial<ShoppingItemRow>;
  old: Partial<ShoppingItemRow>;
}) => void;

function createMockSupabase(initialRows: ShoppingItemRow[]) {
  let postgresHandler: PostgresHandler | null = null;

  const mockChannel = {
    on: vi.fn((_type: string, _filter: unknown, cb: PostgresHandler) => {
      postgresHandler = cb;
      return mockChannel;
    }),
    subscribe: vi.fn((cb?: (status: string) => void) => {
      cb?.('SUBSCRIBED');
      return mockChannel;
    }),
  };

  const insertedRow: ShoppingItemRow = {
    id: 'db-item-99',
    list_id: 'list-1',
    title: 'Churrasqueira Elétrica',
    category: 'Churrasco',
    tier: 'luxo',
    is_purchased: false,
    added_by: 'Eu',
    status: 'pendente',
    assigned_to: 'Eu',
    quantity: 1,
    estimated_price: 350,
    actual_price: null,
    notes: null,
    link: null,
    created_at: new Date().toISOString(),
  };

  const mockClient = {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(async () => ({ data: initialRows, error: null })),
        })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(async () => ({ data: insertedRow, error: null })),
        })),
      })),
      update: vi.fn((patch: Partial<ShoppingItemRow>) => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(async () => ({
              data: { ...initialRows[0], ...patch },
              error: null,
            })),
          })),
        })),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(async () => ({ error: null })),
      })),
    })),
    channel: vi.fn(() => mockChannel),
    removeChannel: vi.fn(async () => 'ok'),
  };

  return {
    client: mockClient as unknown as SupabaseClient,
    emitRealtime: (payload: Parameters<PostgresHandler>[0]) => {
      postgresHandler?.(payload);
    },
  };
}

describe('useRealtimeShoppingList', () => {
  it('loads initial rows, applies optimistic updates, and reacts to Realtime INSERT/UPDATE/DELETE', async () => {
    const initialItem: ShoppingItemRow = {
      id: 'item-1',
      list_id: 'list-1',
      title: 'Jogo de Panelas',
      category: 'Cozinha',
      tier: 'basico',
      is_purchased: false,
      added_by: 'Eu',
      status: 'pendente',
      assigned_to: 'Eu',
      quantity: 1,
      estimated_price: 300,
      actual_price: null,
      notes: null,
      link: null,
      created_at: new Date().toISOString(),
    };

    const { client, emitRealtime } = createMockSupabase([initialItem]);
    const onRemoteChange = vi.fn();

    const { result } = renderHook(() =>
      useRealtimeShoppingList('list-1', {
        actorName: 'Eu',
        partnerName: 'Parceiro(a)',
        onRemoteChange,
        supabaseClient: client,
      })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.items).toHaveLength(1);
    });

    expect(result.current.realtimeStatus).toBe('subscribed');

    // Optimistic addItem
    await act(async () => {
      await result.current.addItem({
        title: 'Churrasqueira Elétrica',
        category: 'Churrasco',
        tier: 'luxo',
        estimated_price: 350,
      });
    });

    expect(result.current.items.some((i) => i.id === 'db-item-99')).toBe(true);

    // Remote INSERT from partner device
    const remoteItem: ShoppingItemRow = {
      ...initialItem,
      id: 'remote-2',
      title: 'Tapete Sala',
      category: 'Decoração',
      added_by: 'Parceiro(a)',
    };

    act(() => {
      emitRealtime({ eventType: 'INSERT', new: remoteItem, old: {} });
    });

    expect(result.current.items.some((i) => i.id === 'remote-2')).toBe(true);
    expect(onRemoteChange).toHaveBeenCalledWith('Parceiro(a) adicionou "Tapete Sala"');

    // Remote UPDATE marking item purchased
    act(() => {
      emitRealtime({
        eventType: 'UPDATE',
        new: { ...remoteItem, is_purchased: true, status: 'comprado' },
        old: remoteItem,
      });
    });

    expect(result.current.items.find((i) => i.id === 'remote-2')?.is_purchased).toBe(true);

    // Remote DELETE
    act(() => {
      emitRealtime({ eventType: 'DELETE', new: {}, old: { id: 'remote-2' } });
    });

    expect(result.current.items.some((i) => i.id === 'remote-2')).toBe(false);
  });
});
