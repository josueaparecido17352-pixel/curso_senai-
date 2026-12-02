const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
});

const brlCompactFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export function formatBRL(value: number, compact = false): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return compact && Number.isInteger(safeValue)
    ? brlCompactFormatter.format(safeValue)
    : brlFormatter.format(safeValue);
}

export function parsePriceInput(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Accept "1.250,50" or "1250.50" or "350"
  const sanitized = trimmed.replace(/[R$\s]/g, '');
  const normalized = sanitized.includes(',')
    ? sanitized.replace(/\./g, '').replace(',', '.')
    : sanitized;

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed * 100) / 100;
}

export function formatPriceInput(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '';
  return value.toFixed(2).replace('.', ',');
}
