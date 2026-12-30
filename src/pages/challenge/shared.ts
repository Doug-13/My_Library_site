import { daysBetween, formatDay, today } from '../../lib/dates';
import type { Challenge } from '../../lib/types';

/** Quanto falta para cumprir: páginas na leitura em grupo, livros no desafio de livros. */
export const goalOf = (c: Challenge) => (c.type === 'group_reading' ? c.bookPageCount || c.targetValue || 0 : c.targetValue || 0);
export const unitOf = (c: Challenge, n: number) => (c.type === 'group_reading' ? (n === 1 ? 'página' : 'páginas') : n === 1 ? 'livro' : 'livros');
export const progressText = (c: Challenge, n: number) => (goalOf(c) ? `${n} de ${goalOf(c)} ${unitOf(c, goalOf(c))}` : `${n} ${unitOf(c, n)}`);

export function whenText(c: Challenge): string {
  const now = today();
  if (now < c.startDate.slice(0, 10)) return `Começa em ${formatDay(c.startDate)}`;
  const left = daysBetween(now, c.endDate);
  if (left < 0) return `Terminou em ${formatDay(c.endDate)}`;
  return left === 0 ? 'Termina hoje' : left === 1 ? 'Termina amanhã' : `Faltam ${left} dias`;
}
export const isOver = (c: Challenge) => c.endDate.slice(0, 10) < today();
