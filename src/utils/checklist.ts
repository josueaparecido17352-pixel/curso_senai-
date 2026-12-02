import type { ShoppingItemInsert, ShoppingItemRow, Tier } from '../lib/supabase/database.types';
import type { Category, CategoryColor, CategoryIconName } from '../types/casasync';

export const DEFAULT_CATEGORY_NAMES = [
  'Cozinha',
  'Limpeza',
  'Cama e Banho',
  'Área de Serviço',
  'Churrasco',
  'Decoração',
] as const;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'Cozinha', name: 'Cozinha', icon: 'utensils', color: 'teal', isDefault: true },
  { id: 'Limpeza', name: 'Limpeza', icon: 'sparkles', color: 'sky', isDefault: true },
  { id: 'Cama e Banho', name: 'Cama e Banho', icon: 'bed', color: 'indigo', isDefault: true },
  { id: 'Área de Serviço', name: 'Área de Serviço', icon: 'wrench', color: 'emerald', isDefault: true },
  { id: 'Churrasco', name: 'Churrasco', icon: 'flame', color: 'amber', isDefault: true },
  { id: 'Decoração', name: 'Decoração', icon: 'lamp', color: 'rose', isDefault: true },
];

export function resolveCategoryMeta(
  name: string,
  customIcon?: CategoryIconName,
  customColor?: CategoryColor
): Category {
  const preset = DEFAULT_CATEGORIES.find(
    (c) => c.name.toLowerCase() === name.trim().toLowerCase()
  );
  if (preset) return preset;

  return {
    id: name.trim(),
    name: name.trim(),
    icon: customIcon ?? 'shopping-bag',
    color: customColor ?? 'violet',
    isDefault: false,
  };
}

export interface StarterTemplateItem {
  title: string;
  category: string;
  tier: Tier;
  quantity: number;
  estimated_price: number;
  notes: string;
}

export const STARTER_CHECKLIST_ITEMS: StarterTemplateItem[] = [
  // 1. Cozinha
  {
    title: 'Jogo de panelas antiaderentes (5 peças)',
    category: 'Cozinha',
    tier: 'basico',
    quantity: 1,
    estimated_price: 349,
    notes: 'Verificar compatibilidade com o fogão',
  },
  {
    title: 'Jogo de pratos e talheres do dia a dia',
    category: 'Cozinha',
    tier: 'basico',
    quantity: 1,
    estimated_price: 220,
    notes: 'Conjunto para 6 pessoas',
  },
  {
    title: 'Potes herméticos de vidro para mantimentos',
    category: 'Cozinha',
    tier: 'basico',
    quantity: 1,
    estimated_price: 140,
    notes: 'Kit com 6 a 8 unidades',
  },
  {
    title: 'Air Fryer 5L Digital',
    category: 'Cozinha',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 450,
    notes: 'Cesto removível fácil de lavar',
  },
  {
    title: 'Cafeteira expresso compacta',
    category: 'Cozinha',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 540,
    notes: 'Modelo preto ou inox',
  },

  // 2. Limpeza
  {
    title: 'Mop giratório + balde e rodos',
    category: 'Limpeza',
    tier: 'basico',
    quantity: 1,
    estimated_price: 115,
    notes: 'Inclui refil extra de microfibra',
  },
  {
    title: 'Kit básico de produtos de limpeza e panos',
    category: 'Limpeza',
    tier: 'basico',
    quantity: 1,
    estimated_price: 95,
    notes: 'Detergente, desinfetante, esponjas e panos',
  },
  {
    title: 'Robô aspirador com mapeamento',
    category: 'Limpeza',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 980,
    notes: 'Aspira e passa pano automaticamente',
  },

  // 3. Cama e Banho
  {
    title: 'Jogos de lençol 100% algodão (2 jogos)',
    category: 'Cama e Banho',
    tier: 'basico',
    quantity: 2,
    estimated_price: 195,
    notes: 'Tamanho Queen — 200+ fios',
  },
  {
    title: 'Toalhas de banho e rosto (kit casal)',
    category: 'Cama e Banho',
    tier: 'basico',
    quantity: 2,
    estimated_price: 160,
    notes: 'Gramatura >= 450g/m²',
  },
  {
    title: 'Edredom dupla face toque acetinado',
    category: 'Cama e Banho',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 360,
    notes: 'Tons neutros (linho ou areia)',
  },

  // 4. Área de Serviço
  {
    title: 'Varal de chão dobrável reforçado',
    category: 'Área de Serviço',
    tier: 'basico',
    quantity: 1,
    estimated_price: 130,
    notes: 'Alumínio ou aço pintado com abas',
  },
  {
    title: 'Cesto organizador de roupas sujas',
    category: 'Área de Serviço',
    tier: 'basico',
    quantity: 1,
    estimated_price: 85,
    notes: 'Divisória claras/escuras',
  },
  {
    title: 'Vaporizador portátil de roupas (Steamer)',
    category: 'Área de Serviço',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 260,
    notes: 'Substitui o ferro no dia a dia',
  },

  // 5. Churrasco
  {
    title: 'Kit grelha, pegador e faca do churrasqueiro',
    category: 'Churrasco',
    tier: 'basico',
    quantity: 1,
    estimated_price: 145,
    notes: 'Inox com cabo de madeira',
  },
  {
    title: 'Tábua de corte rústica com canaleta',
    category: 'Churrasco',
    tier: 'basico',
    quantity: 1,
    estimated_price: 110,
    notes: 'Madeira teca selada',
  },
  {
    title: 'Chopeira elétrica / Cooler térmico premium',
    category: 'Churrasco',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 690,
    notes: 'Para receber amigos nos fins de semana',
  },

  // 6. Decoração
  {
    title: 'Cortinas blackout para sala e quarto',
    category: 'Decoração',
    tier: 'basico',
    quantity: 2,
    estimated_price: 210,
    notes: 'Medir largura e altura das janelas antes',
  },
  {
    title: 'Tapete para sala + almofadas neutras',
    category: 'Decoração',
    tier: 'basico',
    quantity: 1,
    estimated_price: 280,
    notes: 'Fácil de aspirar e lavar',
  },
  {
    title: 'Luminária de piso minimalista + quadros',
    category: 'Decoração',
    tier: 'luxo',
    quantity: 1,
    estimated_price: 420,
    notes: 'Luz quente 2700K para aconchego',
  },
];

export function buildStarterChecklistInserts(
  listId: string,
  existingItems: Pick<ShoppingItemRow, 'title'>[],
  addedBy: string,
  partnerName?: string
): ShoppingItemInsert[] {
  const existingTitles = new Set(existingItems.map((item) => item.title.trim().toLowerCase()));
  const inserts: ShoppingItemInsert[] = [];

  STARTER_CHECKLIST_ITEMS.forEach((template, idx) => {
    if (existingTitles.has(template.title.toLowerCase())) return;

    const assignedTo =
      idx % 3 === 0 ? addedBy : idx % 3 === 1 && partnerName ? partnerName : 'Ambos';

    inserts.push({
      list_id: listId,
      title: template.title,
      category: template.category,
      tier: template.tier,
      is_purchased: false,
      added_by: addedBy,
      status: 'pendente',
      assigned_to: assignedTo,
      quantity: template.quantity,
      estimated_price: template.estimated_price,
      notes: template.notes,
    });
  });

  return inserts;
}
