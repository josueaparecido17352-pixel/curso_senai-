export type Tier = 'basico' | 'luxo';
export type ItemStatus = 'pendente' | 'pesquisando' | 'comprado';

export interface ShoppingListRow {
  id: string;
  name: string;
  share_code: string;
  custom_categories: string[];
  created_at: string;
}

export interface ShoppingItemRow {
  id: string;
  list_id: string;
  title: string;
  category: string;
  tier: Tier;
  is_purchased: boolean;
  added_by: string;
  status: ItemStatus;
  assigned_to: string | null;
  quantity: number;
  estimated_price: number | null;
  actual_price: number | null;
  notes: string | null;
  link: string | null;
  created_at: string;
}

export interface ListMemberRow {
  list_id: string;
  user_id: string;
  display_name: string;
  role: 'owner' | 'partner';
  joined_at: string;
}

export type ShoppingItemInsert = {
  id?: string;
  list_id: string;
  title: string;
  category: string;
  tier: Tier;
  is_purchased?: boolean;
  added_by: string;
  status?: ItemStatus;
  assigned_to?: string | null;
  quantity?: number;
  estimated_price?: number | null;
  actual_price?: number | null;
  notes?: string | null;
  link?: string | null;
};

export type ShoppingItemUpdate = Partial<Omit<ShoppingItemInsert, 'id' | 'list_id'>>;
