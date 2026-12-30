import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/people';
import { Trophy } from '../components/Trophy';
import { Button, Chips, Dialog, Empty, LoadError, Loading, Meter, Tag } from '../components/ui';
import { api } from '../lib/api';
import { formatMoment } from '../lib/dates';
import { useLoad, useTitle } from '../lib/hooks';
import { loadBreakdown, loadRanking, nf, pointRows, type Ranked } from '../lib/ranking';
import { useProfile } from '../lib/session';
import type { PersonalBook } from '../lib/types';

const FIRST = 10;
const ALL = 100;
/** A mesma meta diária do Leiturômetro do app. */
const DAILY_GOAL = 20;
const points = (n: number) => `${nf(n)} ${n === 1 ? 'ponto' : 'pontos'}`;

export default function Ranking() {
  useTitle('Ranking');
  const [view, setView] = useState<'ranking' | 'reading'>('ranking');
  return (
    <>
      <div className="head">
        <h1>Ranking</h1>
        <Chips label="Ver" value={view} onChange={setView} options={[['ranking', 'Classificação'], ['reading', 'Leiturômetro']]} />
      </div>
      {view === 'ranking' ? <Board /> : <ReadingMeter />}
    </>
  );
}

function Board() {
  const { _id: me } = useProfile();
  const [limit, setLimit] = useState(FIRST);
  const { data, error, loading, reload } = useLoad(me, () => loadRanking(me, ALL));
  const [open, setOpen] = useState<Ranked | null>(null);
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const { ranking, currentUser: mine, total } = data;
  const ahead = mine && mine.position > 1 ? ranking.find((r) => r.position === mine.position - 1) : undefined;
  const behind = mine && mine.position === 1 ? ranking[1] : undefined;
  return (
    <div className="rankpage">
      <div>
        <ol className={`podium of${Math.min(3, ranking.length)}`} aria-label="Os três primeiros">
          {ranking.slice(0, 3).map((r) => (
            <li key={r.userId} className={`p${r.position}`}>
              <button type="button" onClick={() => setOpen(r)}>
                <Avatar name={r.name} photo={r.photo} size="l" />
                <strong>{r.name}</strong>
                {r.userId === me && <Tag tone="info">Você</Tag>}
                <span className="step"><b>{r.position}º</b><span className="num">{points(r.points)}</span></span>
              </button>
            </li>
          ))}
        </ol>
        <section>
          <h2>Classificação</h2>
          <ol className="ranking">
            {ranking.slice(0, limit).map((r) => (
              <li key={r.userId} className={r.userId === me ? 'mine' : ''}>
                <button type="button" onClick={() => setOpen(r)}>
                  <b className="num">{r.position}</b>
                  <Avatar name={r.name} photo={r.photo} />
                  <span className="stackd grow">
                    <strong>{r.name} {r.userId === me && <Tag tone="info">Você</Tag>}</strong>
                    <small>{r.booksCompleted} {r.booksCompleted === 1 ? 'livro terminado' : 'livros terminados'}, {nf(r.pagesRead)} {r.pagesRead === 1 ? 'página lida' : 'páginas lidas'}</small>
                  </span>
                  <span className="num score"><b>{nf(r.points)}</b> {r.points === 1 ? 'ponto' : 'pontos'}</span>
                </button>
              </li>
            ))}
          </ol>
          {ranking.length > limit && <p className="center"><Button onClick={() => setLimit(ALL)}>Ver todos</Button></p>}
          {total < 2 && <p className="muted">O ranking compara você com quem você segue. <Link to="/amigos">Encontrar pessoas</Link></p>}
        </section>
      </div>
      <aside>
        {mine && (
          <section className="mystand">
            <Trophy />
            <p>Você ocupa a</p>
            <p className="place"><b>{mine.position}ª</b> posição de {total}</p>
            <p>{points(mine.points)}</p>
            {ahead && (
              <Meter label={ahead.points === mine.points ? `Empate com ${ahead.name}` : `Faltam ${points(ahead.points - mine.points)} para alcançar ${ahead.name}`} value={mine.points} max={ahead.points || 1} />
            )}
            {behind && <p className="muted">{mine.points === behind.points ? `Empate com ${behind.name}.` : `${points(mine.points - behind.points)} à frente de ${behind.name}.`}</p>}
          </section>
        )}
        <MyPoints me={me} />
      </aside>
      {open && <PersonPoints who={open} mine={open.userId === me} onClose={() => setOpen(null)} />}
    </div>
  );
}

function MyPoints({ me }: { me: string }) {
  const { data } = useLoad(me, () => loadBreakdown(me));
  if (!data) return null;
  return (
    <section>
      <h2>Como ganhar pontos</h2>
      <dl className="facts rules-points">{pointRows(data).map((r) => <div key={r.label}><dt>{r.label}<small>{r.rule}</small></dt><dd>{nf(r.points)}</dd></div>)}</dl>
    </section>
  );
}

/** Como no app: tocar em alguém mostra de onde vieram os pontos e os selos. */
function PersonPoints({ who, mine, onClose }: { who: Ranked; mine: boolean; onClose: () => void }) {
  const { data, error, loading, reload } = useLoad(who.userId, () => loadBreakdown(who.userId));
  const badges = data?.badges?.featured.filter((b) => b.badge) ?? [];
  return (
    <Dialog title={mine ? 'Seus pontos' : who.name} onClose={onClose}>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : (
        <>
          <div className="photo"><Avatar name={who.name} photo={who.photo} size="l" /><span className="stackd"><strong className="total">{points(data.stats.totalPoints)}</strong><small>{who.position}º lugar</small></span></div>
          <dl className="facts">{pointRows(data).filter((r) => r.points > 0).map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{nf(r.points)}</dd></div>)}</dl>
          <h3>Conquistas {!!data.badges?.total && <span className="count">{data.badges.total}</span>}</h3>
          {badges.length === 0 ? <p className="muted">Nenhuma ainda.</p> : <p className="tags">{badges.map((b) => <Tag key={b.badgeCode} tone="good">{b.badge!.name}{b.level ? `, nível ${b.level}` : ''}</Tag>)}</p>}
        </>
      )}
      <footer>
        <Button onClick={onClose}>Fechar</Button>
        <Link className="btn primary" to={mine ? '/estatisticas' : `/pessoas/${who.userId}`}>{mine ? 'Ver estatísticas' : 'Ver perfil'}</Link>
      </footer>
    </Dialog>
  );
}

interface Log { _id: string; bookId: string; pagesRead: number; previousPage: number; currentPage: number; readAt: string }

function ReadingMeter() {
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, async () => {
    const [log, books] = await Promise.all([
      api.get<Log[]>(`/reading-progress/user/${me}`),
      api.get<PersonalBook[]>(`/books/${me}/with-loans`),
    ]);
    return { log, titles: new Map(books.map((b) => [b._id, b.title])) };
  });
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const { log, titles } = data;
  const sum = (rows: Log[]) => rows.reduce((n, r) => n + r.pagesRead, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const rows = log.filter((r) => new Date(r.readAt).toDateString() === d.toDateString());
    return { key: d.toDateString(), name: i === 6 ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), total: sum(rows), entries: rows.length };
  });
  const now = days[6];
  const top = Math.max(DAILY_GOAL, ...days.map((d) => d.total));
  return (
    <div className="two">
      <section>
        <h2>Hoje</h2>
        <p className="big"><b>{nf(now.total)}</b> {now.total === 1 ? 'página' : 'páginas'}</p>
        <Meter big label={now.total >= DAILY_GOAL ? 'Meta do dia batida' : `Faltam ${DAILY_GOAL - now.total} para a meta de ${DAILY_GOAL} páginas`} value={now.total} max={DAILY_GOAL} />
        <p className="muted">{now.entries === 0 ? 'Nenhum registro hoje.' : now.entries === 1 ? '1 registro hoje.' : `${now.entries} registros hoje.`}</p>
      </section>
      <section>
        <h2>Últimos 7 dias</h2>
        <ol className="months week">{days.map((d) => <li key={d.key}><b className="num">{nf(d.total)}</b><i style={{ height: `${(d.total / top) * 100}%` }} /><span>{d.name}</span></li>)}</ol>
      </section>
      <section>
        <h2>Últimos registros</h2>
        {log.length === 0 ? <Empty title="Nenhum registro ainda"><p>Registre as páginas de um livro para acompanhar seu ritmo.</p></Empty> : (
          <ul className="facts">
            {log.slice(0, 7).map((r) => (
              <li key={r._id}><div><span className="stackd"><strong>{titles.get(r.bookId) ?? 'Livro removido da estante'}</strong><small>Da página {r.previousPage} à {r.currentPage}, {formatMoment(r.readAt)}</small></span><b className="num">+{nf(r.pagesRead)}</b></div></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
