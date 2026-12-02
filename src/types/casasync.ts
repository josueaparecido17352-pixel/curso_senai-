import type { ItemStatus, ShoppingItemRow, Tier } from '../lib/supabase/database.types';

export type Priority = Tier;
export type { ItemStatus };

export type MemberRole = 'me' | 'partner';

export type CategoryIconName =
  | 'utensils'
  | 'sparkles'
  | 'bed'
  | 'sofa'
  | 'bath'
  | 'tv'
  | 'wrench'
  | 'shopping-bag'
  | 'lamp'
  | 'heart'
  | 'flame';

export type CategoryColor =
  | 'teal'
  | 'sky'
  | 'indigo'
  | 'amber'
  | 'rose'
  | 'emerald'
  | 'violet'
  | 'slate';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconName;
  color: CategoryColor;
  isDefault?: boolean;
}

export type ShoppingItem = ShoppingItemRow;

export interface HouseholdNames {
  householdName: string;
  meName: string;
  partnerName: string;
}

export interface PresencePeer {
  id: string;
  name: string;
  role: MemberRole;
  onlineAt: string;
}

export type PriorityFilter = 'all' | Priority;
export type StatusFilter = 'all' | ItemStatus;
export type AssigneeFilter = 'all' | 'me' | 'partner' | 'both' | 'unassigned';

export interface FilterState {
  search: string;
  category: string | 'all';
  priority: PriorityFilter;
  status: StatusFilter;
  assignee: AssigneeFilter;
}

export interface PriorityBudgetMetrics {
  planned: number;
  spent: number;
  remainingPlanned: number;
  itemCount: number;
  pricedCount: number;
  purchasedCount: number;
  progressPercent: number;
}

export interface BudgetSummary {
  basico: PriorityBudgetMetrics;
  luxo: PriorityBudgetMetrics;
  totalPlanned: number;
  totalSpent: number;
  totalProgressPercent: number;
  unpricedActiveCount: number;
}
