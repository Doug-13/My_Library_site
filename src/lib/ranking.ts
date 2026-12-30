import { api } from './api';
import type { Badge } from './types';

export interface Ranked { position: number; userId: string; name: string; username: string; photo: string | null; points: number; booksCompleted: number; pagesRead: number }
export interface RankingData { total: number; currentUser: Ranked | null; ranking: Ranked[] }
export interface Breakdown {
  stats: { totalPoints: number; booksAdded: number; booksCompleted: number; pagesRead: number; completedLoansCount: number; friendsCount: number; currentStreak: number; challengesCompleted: number };
  pointsBreakdown: Record<string, number>;
  badges?: { total: number; featured: { badgeCode: string; level?: number; badge?: Badge }[] };
}

export const loadRanking = (me: string, limit: number) => api.get<RankingData>(`/gamification/ranking/${me}?period=all&limit=${limit}`);
export const loadBreakdown = (id: string) => api.get<Breakdown>(`/gamification/user-breakdown/${id}`);

/** Regras de pontuação do servidor (gamification.service, rebuildUserStats). */
export const RULES: [key: string, label: string, rule: string][] = [
  ['booksCompletedPoints', 'Livros terminados', '30 por livro'],
  ['challengesPoints', 'Desafios concluídos', '25 por desafio'],
  ['completedLoansPoints', 'Empréstimos devolvidos', '15 por devolução'],
  ['booksAddedPoints', 'Livros na estante', '5 por livro'],
  ['friendsPoints', 'Pessoas que segue', '5 por pessoa'],
  ['pagesReadPoints', 'Páginas lidas', '1 a cada 10 páginas'],
];

/** De onde vieram os pontos. O que sobra do total são os convites, que o servidor não detalha. */
export function pointRows({ stats, pointsBreakdown }: Breakdown): { label: string; rule: string; points: number }[] {
  const rows = RULES.map(([key, label, rule]) => ({ label, rule, points: pointsBreakdown[key] ?? 0 }));
  const invites = stats.totalPoints - rows.reduce((sum, r) => sum + r.points, 0);
  return [...rows, { label: 'Convites', rule: '50 por amigo que entrar', points: Math.max(0, invites) }];
}

export const nf = (n: number) => n.toLocaleString('pt-BR');
