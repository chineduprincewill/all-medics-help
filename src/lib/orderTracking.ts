// ── Order status lifecycle ──────────────────────────────────────────
export const ORDER_STATUSES = [
  'received',
  'confirmed',
  'processing',
  'ready',
  'awaiting_fulfillment',
  'fulfilled',
  'cancelled',
] as const;

export type OrderStatus = typeof ORDER_STATUSES[number];

export const STATUS_META: Record<
  OrderStatus,
  { label: string; short: string; color: string; bg: string; border: string; icon: string; step: number }
> = {
  received:              { label: 'Received',                short: 'Received',   color: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200',    icon: 'Inbox',        step: 0 },
  confirmed:             { label: 'Confirmed',                short: 'Confirmed',  color: 'text-cyan-700',    bg: 'bg-cyan-50',     border: 'border-cyan-200',    icon: 'CheckCircle',  step: 1 },
  processing:            { label: 'Processing',               short: 'Processing', color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   icon: 'Loader',       step: 2 },
  ready:                 { label: 'Ready',                    short: 'Ready',      color: 'text-violet-700',  bg: 'bg-violet-50',   border: 'border-violet-200',  icon: 'PackageCheck', step: 3 },
  awaiting_fulfillment:  { label: 'Awaiting Pick up / Delivery', short: 'Awaiting', color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  icon: 'Truck',        step: 4 },
  fulfilled:             { label: 'Picked up / Delivered',    short: 'Fulfilled',  color: 'text-green-700',   bg: 'bg-green-50',    border: 'border-green-200',   icon: 'CheckCircle2', step: 5 },
  cancelled:             { label: 'Cancelled',                short: 'Cancelled',  color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     icon: 'XCircle',      step: -1 },
};

export const STATUS_FLOW: OrderStatus[] = [
  'received', 'confirmed', 'processing', 'ready', 'awaiting_fulfillment', 'fulfilled',
];

export function nextStatus(current: OrderStatus): OrderStatus | null {
  const idx = STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
}

export function statusStep(status: OrderStatus): number {
  return STATUS_META[status]?.step ?? -1;
}

export function formatCurrency(amount: number | string, currency = 'NGN'): string {
  const symbols: Record<string, string> = { NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R' };
  const sym = symbols[currency] || currency || '₦';
  return `${sym}${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.floor(day / 30);
  return `${mo}mo ago`;
}

export function turnAroundTime(createdAt: string, fulfilledAt?: string | null): string {
  const start = new Date(createdAt).getTime();
  const end = fulfilledAt ? new Date(fulfilledAt).getTime() : Date.now();
  const diffMs = end - start;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ${min % 60}m`;
  const day = Math.floor(hr / 24);
  return `${day}d ${hr % 24}h`;
}

export function getStatusHistoryDuration(history: { status: string; created_at: string }[]): string {
  if (!history || history.length < 2) return '—';
  const first = history[0];
  const last = history[history.length - 1];
  return turnAroundTime(first.created_at, last.created_at);
}

// ── Types ───────────────────────────────────────────────────────────
export interface OrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  price: number;
  currency: string;
  quantity: number;
  shipping_mode: 'pickup' | 'delivery';
  subtotal: number;
  provider_id?: string | null;
  provider_name?: string | null;
  provider_email?: string | null;
}

export interface StatusHistoryEntry {
  id: string;
  status: string;
  previous_status: string | null;
  changed_by: string | null;
  changed_by_role: string;
  notes: string | null;
  created_at: string;
}

export interface OrderWithItems {
  id: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  user_id: string | null;
  shipping_name: string;
  shipping_email: string;
  shipping_phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_country: string | null;
  shipping_postal_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  status_history?: StatusHistoryEntry[];
}
