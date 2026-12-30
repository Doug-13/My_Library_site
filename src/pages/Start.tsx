import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shelf } from '../components/Shelf';
import { Trophy } from '../components/Trophy';
import { Alert, Button, Cover, coverUrl, Dialog, Field, LoadError, Loading, Meter } from '../components/ui';
import { api } from '../lib/api';
import { today } from '../lib/dates';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { loadRanking } from '../lib/ranking';
import { byline } from '../lib/text';
import type { PersonalBook } from '../lib/types';

interface ReadingBook { _id: string; title: string; author: string; image_url: string; currentPage: number; page_count: number }
interface Home {
  streak: { current: number; longest: number; readToday: boolean; atRisk: boolean };
  pagesToday: number;
  pagesWeek: number;
  goal: { year: number; target: number; completed: number } | null;
  year: number;
  completedThisYear: number;
  reading: ReadingBook[];
  gettingStarted: { steps: { key: string; title: string; done: boolean; action: string }[]; done: number; total: number };
}
interface Tip { googleId?: string; title: string; authors?: string[]; thumbnail?: string; categories?: string[]; description?: string; isbn?: string; page_count?: number; reason?: string; readers?: number }

const STEP_LINK: Record<string, string> = { genres: '/perfil', add_book: '/acervo', library: '/acervo', find_friends: '/amigos', invite: '/perfil#convite' };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function headline({ streak }: Home): [string, string] {
  if (streak.current === 0) return ['Vamos ler hoje?', 'Registre algumas páginas para começar uma sequência.'];
  const days = plural(streak.current, 'dia seguido lendo', 'dias seguidos lendo');
  if (streak.atRisk || !streak.readToday) return [days, 'Leia um pouco hoje para não perder a sequência.'];
  return [days, `Sua maior sequência é de ${plural(streak.longest, 'dia', 'dias')}.`];
}

export default function Start() {
  useTitle('Início');
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, () => api.get<Home>(`/engagement/${me}/home`));
  const books = useLoad(me, () => api.get<PersonalBook[]>(`/books/${me}/with-loans`));
  const rank = useLoad(me, () => loadRanking(me, 1));
  const [goal, setGoal] = useState(false);
  const [paging, setPaging] = useState<ReadingBook | null>(null);
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const [title, detail] = headline(data);
  const { gettingStarted: first } = data;
  const [now, ...others] = data.reading;
  const todo = first.steps.filter((s) => !s.done);
  return (
    <>
      <section className="wall">
        {now?.image_url && <img key={now.image_url} className="glow" src={coverUrl(now.image_url)} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
        <header>
          <h1>{title}</h1>
          <p>{detail}</p>
          {rank.data?.currentUser && rank.data.total > 1 && (
            <Link to="/ranking" className="myrank"><Trophy />Você ocupa a <b>{rank.data.currentUser.position}ª posição</b> do ranking</Link>
          )}
        </header>
        <div className="board">
          <div className="now">
            {now ? (
              <>
                <Link to={`/acervo/${now._id}`} tabIndex={-1} aria-hidden="true"><Cover src={now.image_url} title={now.title} size="l" /></Link>
                <div>
                  <p>Lendo agora</p>
                  <h2><Link to={`/acervo/${now._id}`}>{now.title}</Link></h2>
                  <p>{now.author}</p>
                  {now.page_count > 0
                    ? <Meter label={`Página ${now.currentPage} de ${now.page_count}`} value={now.currentPage} max={now.page_count} />
                    : now.currentPage > 0 && <p>Página {now.currentPage}</p>}
                  <Button kind="primary" onClick={() => setPaging(now)}>Registrar páginas</Button>
                </div>
              </>
            ) : (
              <div>
                <h2>Qual vai ser o próximo livro?</h2>
                <p>Abra um livro da estante e marque como Lendo.</p>
                <Link className="btn primary" to="/acervo">Escolher um livro</Link>
              </div>
            )}
          </div>
          {books.data && <Shelf books={books.data.filter((b) => b._id !== now?._id)} />}
          <div className="tally">
            <section>
              <div className="head"><h2>Meta de {data.year}</h2>{data.goal && <Button kind="quiet" onClick={() => setGoal(true)}>Mudar</Button>}</div>
              {data.goal ? <GoalShelf {...data.goal} books={books.data ?? []} /> : (
                <p>Você terminou {plural(data.completedThisYear, 'livro', 'livros')} este ano. Quantos quer ler? <Button onClick={() => setGoal(true)}>Definir meta</Button></p>
              )}
            </section>
            <section>
              <h2>Ritmo</h2>
              <dl className="pair">
                <div><dd>{data.pagesToday}</dd><dt>{data.pagesToday === 1 ? 'página hoje' : 'páginas hoje'}</dt></div>
                <div><dd>{data.pagesWeek}</dd><dt>em 7 dias</dt></div>
              </dl>
            </section>
          </div>
        </div>
      </section>
      <div className="duo">
      {others.length > 0 && (
        <section>
          <h2>Também na mesa</h2>
          <ul className="also">
            {others.map((b) => (
              <li key={b._id}>
                <Link to={`/acervo/${b._id}`}>
                  <Cover src={b.image_url} title={b.title} size="c" />
                  <span className="grow"><strong>{b.title}</strong><small className="block">{b.author}</small>
                    {b.page_count > 0 && <Meter label={`Página ${b.currentPage} de ${b.page_count}`} value={b.currentPage} max={b.page_count} />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {todo.length > 0 && (
        <section className="firsts">
          <div><h2>Primeiros passos</h2><Meter label={`${first.done} de ${first.total} feitos`} value={first.done} max={first.total} /></div>
          <ul>
            {todo.slice(0, 3).map((s) => (
              <li key={s.key}>
                {s.action === 'goal' ? <button type="button" className="btn plain" onClick={() => setGoal(true)}>{s.title}</button>
                  : <Link className="btn plain" to={STEP_LINK[s.action] ?? '/acervo'}>{s.title}</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      <Tips />
      {paging && <PagesDialog book={paging} onClose={() => setPaging(null)} onSaved={async () => { await Promise.all([reload(), books.reload(), rank.reload()]); setPaging(null); }} />}
      {goal && <GoalDialog year={data.year} target={data.goal?.target} onClose={() => setGoal(false)} onSaved={async () => { await reload(); setGoal(false); }} />}
    </>
  );
}

/** Cada livro da meta é um lugar: os terminados mostram a capa, os outros são vagas. */
function GoalShelf({ year, target, completed, books }: { year: number; target: number; completed: number; books: PersonalBook[] }) {
  const left = target - completed;
  const text = `${completed} de ${plural(target, 'livro', 'livros')}. ${left > 0 ? `${left === 1 ? 'Falta' : 'Faltam'} ${left}.` : 'Meta cumprida.'}`;
  if (target > 18) return <Meter big label={text} value={completed} max={target} />;
  const finished = books.filter((b) => b.status === 'lido' && (b.readingEndDate ?? String(year)).startsWith(String(year)));
  return (
    <>
      <div className="slots" aria-hidden="true">
        {Array.from({ length: target }, (_, i) => {
          const book = i < completed ? finished[i] : undefined;
          return book ? <Cover key={i} src={book.image_url} title={book.title} /> : <i key={i} className={i < completed ? 'on' : ''} />;
        })}
      </div>
      <p>{text}</p>
    </>
  );
}

function PagesDialog({ book, onClose, onSaved }: { book: ReadingBook; onClose: () => void; onSaved: () => Promise<void> }) {
  const [page, setPage] = useState('');
  const { busy, error, run } = useAction();
  const total = book.page_count;
  const n = Number(page);
  const done = total > 0 && n >= total;
  const save = () => run(async () => {
    await api.patch(`/reading-progress/book/${book._id}`, { currentPage: n, ...(done ? { status: 'lido', readingEndDate: today() } : { status: 'lendo' }) });
    await onSaved();
  });
  return (
    <Dialog title={book.title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Field label="Em que página você está" type="number" required min={0} max={total || undefined} autoFocus value={page} onChange={(e) => setPage(e.target.value)}
          hint={`Você estava na página ${book.currentPage}${total ? ` de ${total}` : ''}.`} />
        {done && <p role="status">Ao salvar, o livro fica marcado como lido.</p>}
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button></footer>
      </form>
    </Dialog>
  );
}

function GoalDialog({ year, target, onClose, onSaved }: { year: number; target?: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [n, setN] = useState(String(target ?? 12));
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Meta de ${year}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.post(`/engagement/${me}/goal`, { target: Number(n) }); await onSaved(); }); }}>
        <Field label="Quantos livros quer ler" type="number" required min={1} max={500} autoFocus value={n} onChange={(e) => setN(e.target.value)} />
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button></footer>
      </form>
    </Dialog>
  );
}

/** Quantas pessoas do Bibliotech têm o livro na estante. */
function Readers({ n }: { n: number }) {
  return (
    <span className="readers">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8.5 2.2-8.5 5.5V21h17v-1.5C20.5 16.2 16.4 14 12 14Z" fill="currentColor" /></svg>
      {plural(n, 'pessoa tem', 'pessoas têm')}
    </span>
  );
}

/** Indicações carregam à parte: dependem do Google Books e podem demorar ou falhar. */
function Tips() {
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, async () => {
    const [mine, others] = await Promise.allSettled([
      api.get<{ recommendations?: Tip[]; needsGenres?: boolean }>(`/recommendations/user/${me}?limit=12`),
      api.get<{ items?: Tip[] }>(`/recommendations/user/${me}/community?limit=12`),
    ]);
    if (mine.status === 'rejected' && others.status === 'rejected') throw mine.reason;
    return {
      needsGenres: mine.status === 'fulfilled' && !!mine.value.needsGenres,
      mine: mine.status === 'fulfilled' ? mine.value.recommendations ?? [] : [],
      others: others.status === 'fulfilled' ? others.value.items ?? [] : [],
    };
  });
  const [open, setOpen] = useState<Tip | null>(null);
  if (loading) return <section><h2>Indicações para você</h2><Loading /></section>;
  if (!data) return <section><h2>Indicações para você</h2><LoadError message={error!} retry={reload} /></section>;
  const shelf = (title: string, tips: Tip[]) => tips.length > 0 && (
    <section>
      <h2>{title}</h2>
      <ul className={tips.length <= 6 ? 'grid few line' : 'grid tips line'}>
        {tips.map((t, i) => (
          <li key={t.googleId ?? i}>
            <button type="button" onClick={() => setOpen(t)}>
              <Cover src={t.thumbnail} title={t.title} />
              <span className="bookinfo">
                <strong>{t.title}</strong><small>{byline(t.authors)}</small>
                {!!t.readers && <Readers n={t.readers} />}
                {tips.length <= 6 && (t.description || t.reason) && <span className="blurb">{t.description || t.reason}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <>
      {data.needsGenres && <section><h2>Indicações para você</h2><p><Link to="/perfil">Conte de quais gêneros você gosta</Link> para receber indicações.</p></section>}
      {shelf('Indicações para você', data.mine)}
      {shelf('Nas estantes de outros leitores', data.others)}
      {open && <TipDialog key={open.title} tip={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function TipDialog({ tip, onClose }: { tip: Tip; onClose: () => void }) {
  const { _id: me } = useProfile();
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const add = () => run(async () => {
    const body = {
      title: tip.title, author: byline(tip.authors) || 'Autor desconhecido', isbn: tip.isbn, description: tip.description,
      image_url: tip.thumbnail, page_count: tip.page_count, genre: tip.categories?.[0],
    };
    await api.post('/books', {
      ...Object.fromEntries(Object.entries(body).filter(([, v]) => v)),
      owner_id: me, prateleira: 'Quero ler', status: 'não lido', visibility: 'private', book_format: 'physical',
    });
    setSaved(true);
  });
  return (
    <Dialog wide title={tip.title} onClose={onClose}>
      <div className="bookhead">
        <Cover src={tip.thumbnail} title={tip.title} size="l" />
        <div>
          <p><strong>{byline(tip.authors)}</strong></p>
          {!!tip.readers && <p><Readers n={tip.readers} /></p>}
          {tip.reason && !tip.readers && <p className="muted">{tip.reason}</p>}
          {tip.description && <p className="desc">{tip.description}</p>}
        </div>
      </div>
      <Alert>{error}</Alert>
      {saved && <p role="status">Livro guardado na prateleira Quero ler.</p>}
      <footer>
        <Button onClick={onClose}>Fechar</Button>
        {!saved && <Button kind="primary" disabled={busy} onClick={() => void add()}>{busy ? 'Salvando…' : 'Quero ler'}</Button>}
      </footer>
    </Dialog>
  );
}
