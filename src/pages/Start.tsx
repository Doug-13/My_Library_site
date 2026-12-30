import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Cover, Dialog, Field, LoadError, Loading, Meter } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { byline } from '../lib/text';

interface Home {
  streak: { current: number; longest: number; readToday: boolean; atRisk: boolean };
  pagesToday: number;
  pagesWeek: number;
  goal: { year: number; target: number; completed: number } | null;
  year: number;
  completedThisYear: number;
  reading: { _id: string; title: string; author: string; image_url: string; currentPage: number; page_count: number }[];
  gettingStarted: { steps: { key: string; title: string; done: boolean; action: string }[]; done: number; total: number };
}
interface Tip { googleId?: string; title: string; authors?: string[]; thumbnail?: string; categories?: string[]; description?: string; isbn?: string; page_count?: number; reason?: string }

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
  const { _id: me, nome_completo } = useProfile();
  const { data, error, loading, reload } = useLoad(me, () => api.get<Home>(`/engagement/${me}/home`));
  const [goal, setGoal] = useState(false);
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const [title, detail] = headline(data);
  const { gettingStarted: first } = data;
  return (
    <>
      <p className="hello">Olá, {nome_completo.split(' ')[0]}</p>
      <section className="today">
        <div><h1>{title}</h1><p>{detail}</p></div>
        <dl className="pair">
          <div><dd>{data.pagesToday}</dd><dt>páginas hoje</dt></div>
          <div><dd>{data.pagesWeek}</dd><dt>nos últimos 7 dias</dt></div>
        </dl>
      </section>
      <div className="two">
        <section>
          <h2>Lendo agora</h2>
          {data.reading.length === 0 ? <p className="muted">Nenhum livro em andamento. <Link to="/acervo">Escolha um da sua estante.</Link></p> : (
            <ul className="rows">
              {data.reading.map((b) => (
                <li key={b._id}>
                  <Link to={`/acervo/${b._id}`}>
                    <Cover src={b.image_url} title={b.title} size="s" />
                    <span className="grow"><strong>{b.title}</strong>
                      {b.page_count > 0 ? <Meter label={`Página ${b.currentPage} de ${b.page_count}`} value={b.currentPage} max={b.page_count} /> : <small className="block">{b.author}</small>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="head"><h2>Meta de {data.year}</h2>{data.goal && <Button kind="quiet" onClick={() => setGoal(true)}>Mudar</Button>}</div>
          {data.goal
            ? <Meter big label={data.goal.completed >= data.goal.target ? `Meta cumprida: ${data.goal.completed} de ${data.goal.target} livros` : `${data.goal.completed} de ${data.goal.target} livros`} value={data.goal.completed} max={data.goal.target} />
            : <><p>Você terminou {plural(data.completedThisYear, 'livro', 'livros')} este ano. Quantos quer ler?</p><Button onClick={() => setGoal(true)}>Definir meta</Button></>}
        </section>
      </div>
      {first.done < first.total && (
        <section>
          <h2>Primeiros passos <span className="count">{first.done} de {first.total}</span></h2>
          <ol className="steps">
            {first.steps.map((s) => (
              <li key={s.key} className={s.done ? 'done' : ''}>
                {s.done ? <span className="muted">{s.title}</span>
                  : s.action === 'goal' ? <button type="button" className="textlink" onClick={() => setGoal(true)}>{s.title}</button>
                    : <Link to={STEP_LINK[s.action] ?? '/acervo'}>{s.title}</Link>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <Tips />
      {goal && <GoalDialog year={data.year} target={data.goal?.target} onClose={() => setGoal(false)} onSaved={async () => { await reload(); setGoal(false); }} />}
    </>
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
      <ul className="grid">
        {tips.map((t, i) => (
          <li key={t.googleId ?? i}>
            <button type="button" onClick={() => setOpen(t)}>
              <Cover src={t.thumbnail} title={t.title} /><strong>{t.title}</strong><small>{byline(t.authors)}</small>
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
          {tip.reason && <p className="muted">{tip.reason}</p>}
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
