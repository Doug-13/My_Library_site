// Datas de empréstimo são dias (AAAA-MM-DD). Nada de fuso: comparar texto já basta.

/** Dia de hoje no relógio da pessoa. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86_400_000);
}

export function formatDay(day?: string | null): string {
  if (!day) return '';
  const [y, m, d] = day.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function monthName(month: string): string {
  return new Date(`${month}-01T00:00:00Z`)
    .toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })
    .replace('.', '');
}

export function dueText(dueDate: string, now = today()): string {
  const n = daysBetween(now, dueDate);
  if (n < -1) return `${-n} dias de atraso`;
  if (n === -1) return '1 dia de atraso';
  if (n === 0) return 'Vence hoje';
  if (n === 1) return 'Vence amanhã';
  return `Vence em ${n} dias`;
}

/** Momento exato (não só o dia), no relógio da pessoa. */
export function formatMoment(iso?: string | null): string {
  const d = new Date(iso ?? NaN);
  return isNaN(+d) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
