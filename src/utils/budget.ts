import type { BudgetSummary, Priority, PriorityBudgetMetrics, ShoppingItem } from '../types/casasync';

function createEmptyMetrics(): PriorityBudgetMetrics {
  return {
    planned: 0,
    spent: 0,
    remainingPlanned: 0,
    itemCount: 0,
    pricedCount: 0,
    purchasedCount: 0,
    progressPercent: 0,
  };
}

function calculatePriorityMetrics(items: ShoppingItem[], priority: Priority): PriorityBudgetMetrics {
  const metrics = createEmptyMetrics();

  for (const item of items) {
    if (item.tier !== priority) continue;

    const qty = Math.max(1, item.quantity || 1);
    metrics.itemCount += 1;

    const hasEstimated = typeof item.estimated_price === 'number' && item.estimated_price >= 0;
    const hasActual = typeof item.actual_price === 'number' && item.actual_price >= 0;

    if (hasEstimated || hasActual) {
      metrics.pricedCount += 1;
    }

    const plannedUnit = hasEstimated ? item.estimated_price! : hasActual ? item.actual_price! : 0;
    const itemPlanned = plannedUnit * qty;
    const isPurchased = item.is_purchased || item.status === 'comprado';

    if (isPurchased) {
      metrics.purchasedCount += 1;
      const spentUnit = hasActual ? item.actual_price! : hasEstimated ? item.estimated_price! : 0;
      const itemSpent = spentUnit * qty;
      metrics.spent += itemSpent;
      metrics.planned += itemPlanned > 0 ? itemPlanned : itemSpent;
    } else {
      metrics.planned += itemPlanned;
      metrics.remainingPlanned += itemPlanned;
    }
  }

  metrics.planned = Math.round(metrics.planned * 100) / 100;
  metrics.spent = Math.round(metrics.spent * 100) / 100;
  metrics.remainingPlanned = Math.round(metrics.remainingPlanned * 100) / 100;
  metrics.progressPercent =
    metrics.planned > 0 ? Math.min(100, Math.round((metrics.spent / metrics.planned) * 100)) : 0;

  return metrics;
}

export function calculateBudgetSummary(items: ShoppingItem[]): BudgetSummary {
  const basico = calculatePriorityMetrics(items, 'basico');
  const luxo = calculatePriorityMetrics(items, 'luxo');

  const totalPlanned = Math.round((basico.planned + luxo.planned) * 100) / 100;
  const totalSpent = Math.round((basico.spent + luxo.spent) * 100) / 100;
  const totalProgressPercent =
    totalPlanned > 0 ? Math.min(100, Math.round((totalSpent / totalPlanned) * 100)) : 0;

  const unpricedActiveCount = items.filter(
    (item) =>
      !item.is_purchased &&
      item.status !== 'comprado' &&
      item.estimated_price === null &&
      item.actual_price === null
  ).length;

  return {
    basico,
    luxo,
    totalPlanned,
    totalSpent,
    totalProgressPercent,
    unpricedActiveCount,
  };
}
