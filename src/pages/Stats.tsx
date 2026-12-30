import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/people';
import { Chips, Empty, LoadError, Loading, Meter, Tag } from '../components/ui';
import { api } from '../lib/api';
import { monthName, today } from '../lib/dates';
import { useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { Badge, PersonalBook } from '../lib/types';

interface Breakdown {
  stats: { totalPoints: number; booksAdded: number; booksCompleted: number; pagesRead: number; completedLoansCount: number; friendsCount: number; currentStreak: number; challengesCompleted: number };
  pointsBreakdown: Record<string, number>;
}
interface BadgeRow { badgeCode: string; badge: Badge; currentValue: number; currentLevel: number; nextTarget: number; progressPercent: number; status: 'in_progress' | 'locked' | 'completed' }
interface Ranked { position: number; userId: string; name: string; photo: string | null; points: number; booksCompleted: number }

const POINTS: [string, string][] = [
  ['booksCompletedPoints', 'Livros terminados'], ['booksAddedPoints', 'Livros na estante'], ['pagesReadPoints', 'Páginas lidas'],
  ['completedLoansPoints', 'Empréstimos devolvidos'], ['friendsPoints', 'Amigos'], ['challengesPoints', 'Desafios'],
];

function lastMonths(n: number): string[] {
  const [y, m] = today().split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - n + i, 1)).toISOString().slice(0, 7));
}

export default function Stats() {
  useTitle('Estatísticas');
  const { _id: me } = useProfile();
  const [view, setView] = useState<'reading' | 'badges' | 'ranking'>('reading');
  return (
    <>
      <div className="head"><h1>Estatísticas</h1></div>
      <Chips label="Ver" value={view} onChange={setView} options={[['reading', 'Leitura'], ['badges', 'Conquistas'], ['ranking', 'Ranking dos amigos']]} />
      {view === 'reading' ? <Reading me={me} /> : view === 'badges' ? <Badges me={me} /> : <Ranking me={me} />}
    </>
  );
}

function Reading({ me }: { me: string }) {
  const { data, error, loading, reload } = useLoad(me, async () => {
    const [breakdown, books, log] = await Promise.all([
      api.get<Breakdown>(`/gamification/user-breakdown/${me}`),
      api.get<PersonalBook[]>(`/books/${me}/with-loans`),
      api.get<{ pagesRead: number; readAt: string }[]>(`/reading-progress/user/${me}`),
    ]);
    return { ...breakdown, books, log };
  });
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const { stats, pointsBreakdown, books, log } = data;
  const count = (s: string) => books.filter((b) => (b.status ?? 'não lido') === s).length;
  const months = lastMonths(6).map((month) => ({ month, total: log.filter((r) => r.readAt?.startsWith(month)).reduce((sum, r) => sum + r.pagesRead, 0) }));
  const top = Math.max(1, ...months.map((m) => m.total));
  const genres = Object.entries(books.reduce<Record<string, number>>((acc, b) => { const g = b.genre?.trim() || 'Outros'; acc[g] = (acc[g] ?? 0) + 1; return acc; }, {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <>
      <dl className="figures">
        <div><dd>{books.length}</dd><dt>livros na estante</dt></div>
        <div><dd>{stats.booksCompleted}</dd><dt>terminados</dt></div>
        <div><dd>{stats.pagesRead.toLocaleString('pt-BR')}</dd><dt>páginas lidas</dt></div>
        <div><dd>{stats.currentStreak}</dd><dt>{stats.currentStreak === 1 ? 'dia seguido' : 'dias seguidos'}</dt></div>
      </dl>
      <div className="two">
        <section>
          <h2>Páginas por mês</h2>
          <ol className="months">
            {months.map((m) => <li key={m.month}><b className="num">{m.total}</b><i style={{ height: `${(m.total / top) * 100}%` }} /><span>{monthName(m.month)}</span></li>)}
          </ol>
        </section>
        <section>
          <h2>Situação da estante</h2>
          {books.length === 0 ? <p className="muted">Sua estante está vazia.</p> : (['lido', 'lendo', 'não lido'] as const).map((s) => (
            <Meter key={s} label={{ lido: 'Lidos', lendo: 'Lendo', 'não lido': 'Não lidos' }[s]} note={String(count(s))} value={count(s)} max={books.length} />
          ))}
        </section>
        <section>
          <h2>Gêneros que você mais tem</h2>
          {genres.length === 0 ? <p className="muted">Adicione livros para ver seus gêneros.</p> : genres.map(([g, n]) => <Meter key={g} label={g} note={String(n)} value={n} max={genres[0][1]} />)}
        </section>
        <section>
          <h2>Seus {stats.totalPoints} pontos</h2>
          <dl className="facts">{POINTS.map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{pointsBreakdown[k] ?? 0}</dd></div>)}</dl>
        </section>
      </div>
    </>
  );
}

function Badges({ me }: { me: string }) {
  const { data, error, loading, reload } = useLoad(me, () => api.get<{ summary: { total: number }; badges: BadgeRow[] }>(`/badges/user/${me}/progress`));
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  if (data.badges.length === 0) return <Empty title="Nenhuma conquista disponível ainda" />;
  return (
    <ul className="badges">
      {data.badges.map((b) => (
        <li key={b.badgeCode} className={b.currentLevel ? 'won' : ''}>
          <div className="head"><h3>{b.badge.name}</h3>{b.currentLevel > 0 && <Tag tone="good">Nível {b.currentLevel}</Tag>}</div>
          <p>{b.badge.description}</p>
          <Meter label={b.status === 'completed' ? 'Completa' : `${b.currentValue} de ${b.nextTarget}`} value={b.progressPercent} max={100} />
        </li>
      ))}
    </ul>
  );
}

function Ranking({ me }: { me: string }) {
  const { data, error, loading, reload } = useLoad(me, () => api.get<{ ranking: Ranked[] }>(`/gamification/ranking/${me}?limit=50`));
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  return (
    <>
      <ol className="ranking">
        {data.ranking.map((r) => (
          <li key={r.userId} className={r.userId === me ? 'mine' : ''}>
            <b className="num">{r.position}</b>
            <Avatar name={r.name} photo={r.photo} />
            <span className="stackd grow"><strong>{r.userId === me ? 'Você' : <Link to={`/pessoas/${r.userId}`}>{r.name}</Link>}</strong><small>{r.booksCompleted} {r.booksCompleted === 1 ? 'livro terminado' : 'livros terminados'}</small></span>
            <span className="num"><b>{r.points}</b> pontos</span>
          </li>
        ))}
      </ol>
      {data.ranking.length < 2 && <p className="muted">O ranking mostra quem você segue. <Link to="/amigos">Encontrar pessoas</Link></p>}
    </>
  );
}
