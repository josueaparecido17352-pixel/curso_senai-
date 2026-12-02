// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { ShoppingItem } from '../types/casasync';
import { calculateBudgetSummary } from '../utils/budget';
import { buildStarterChecklistInserts, DEFAULT_CATEGORY_NAMES } from '../utils/checklist';
import { formatBRL, parsePriceInput } from '../utils/currency';
import { normalizeRoomCode } from '../utils/roomCode';

describe('currency utilities', () => {
  it('parses Brazilian and dot-decimal price strings', () => {
    expect(parsePriceInput('249,90')).toBe(249.9);
    expect(parsePriceInput('1.250,50')).toBe(1250.5);
    expect(parsePriceInput('R$ 300')).toBe(300);
    expect(parsePriceInput('99.5')).toBe(99.5);
    expect(parsePriceInput('')).toBeUndefined();
    expect(parsePriceInput('-10')).toBeUndefined();
  });

  it('formats BRL currency cleanly', () => {
    expect(formatBRL(350, true)).toContain('350');
    expect(formatBRL(199.9)).toContain('199,90');
  });
});

describe('calculateBudgetSummary', () => {
  it('separates planned vs spent totals for basics and luxuries', () => {
    const items: ShoppingItem[] = [
      {
        id: '1',
        list_id: 'list-1',
        title: 'Panelas',
        category: 'Cozinha',
        tier: 'basico',
        is_purchased: true,
        added_by: 'Eu',
        status: 'comprado',
        assigned_to: 'Eu',
        quantity: 1,
        estimated_price: 300,
        actual_price: 250,
        notes: null,
        link: null,
        created_at: new Date().toISOString(),
      },
      {
        id: '2',
        list_id: 'list-1',
        title: 'Lençol',
        category: 'Cama e Banho',
        tier: 'basico',
        is_purchased: false,
        added_by: 'Parceiro(a)',
        status: 'pendente',
        assigned_to: 'Parceiro(a)',
        quantity: 2,
        estimated_price: 150,
        actual_price: null,
        notes: null,
        link: null,
        created_at: new Date().toISOString(),
      },
      {
        id: '3',
        list_id: 'list-1',
        title: 'Air Fryer',
        category: 'Cozinha',
        tier: 'luxo',
        is_purchased: false,
        added_by: 'Eu',
        status: 'pesquisando',
        assigned_to: 'Ambos',
        quantity: 1,
        estimated_price: 400,
        actual_price: null,
        notes: null,
        link: null,
        created_at: new Date().toISOString(),
      },
      {
        id: '4',
        list_id: 'list-1',
        title: 'Item sem preço',
        category: 'Limpeza',
        tier: 'basico',
        is_purchased: false,
        added_by: 'Eu',
        status: 'pendente',
        assigned_to: null,
        quantity: 1,
        estimated_price: null,
        actual_price: null,
        notes: null,
        link: null,
        created_at: new Date().toISOString(),
      },
    ];

    const summary = calculateBudgetSummary(items);

    expect(summary.basico.planned).toBe(600);
    expect(summary.basico.spent).toBe(250);
    expect(summary.basico.purchasedCount).toBe(1);
    expect(summary.basico.itemCount).toBe(3);

    expect(summary.luxo.planned).toBe(400);
    expect(summary.luxo.spent).toBe(0);
    expect(summary.luxo.itemCount).toBe(1);

    expect(summary.totalPlanned).toBe(1000);
    expect(summary.totalSpent).toBe(250);
    expect(summary.totalProgressPercent).toBe(25);
    expect(summary.unpricedActiveCount).toBe(1);
  });
});

describe('starter checklist across 6 categories & room codes', () => {
  it('populates all 6 categories with basico and luxo items without duplicates', () => {
    const inserts = buildStarterChecklistInserts('list-uuid', [], 'Eu', 'Parceiro(a)');
    const categoriesPresent = new Set(inserts.map((i) => i.category));

    for (const cat of DEFAULT_CATEGORY_NAMES) {
      expect(categoriesPresent.has(cat)).toBe(true);
    }

    expect(inserts.some((i) => i.tier === 'basico')).toBe(true);
    expect(inserts.some((i) => i.tier === 'luxo')).toBe(true);

    const secondPass = buildStarterChecklistInserts('list-uuid', inserts, 'Eu', 'Parceiro(a)');
    expect(secondPass).toHaveLength(0);
  });

  it('normalizes room codes consistently', () => {
    expect(normalizeRoomCode('ab12')).toBe('CASA-AB12');
    expect(normalizeRoomCode('casa-demo')).toBe('CASA-DEMO');
  });
});
