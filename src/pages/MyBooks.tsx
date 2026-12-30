import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookDialog, STATUS } from '../components/BookDialogs';
import { Button, Chips, Cover, Empty, LoadError, Loading, Search, Tag } from '../components/ui';
import { api } from '../lib/api';
import { today } from '../lib/dates';
import { useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { fold } from '../lib/text';
import type { PersonalBook, ReadingStatus } from '../lib/types';

const STEP = 60;
export const openLoan = (b: PersonalBook) => b.loans.find((l) => l.status === 'Pendente');

export default function MyBooks() {
  useTitle('Meus livros');
  const { _id: me } = useProfile();
  const { data: books, error, loading, reload } = useLoad(me, () => api.get<PersonalBook[]>(`/books/${me}/with-loans`));
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState<ReadingStatus | 'todos' | 'emprestado'>('todos');
  const [shelf, setShelf] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [form, setForm] = useState(params.has('novo'));

  const shelves = useMemo(
    () => [...new Set((books ?? []).map((b) => b.prateleira?.trim()).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [books],
  );
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    return (books ?? [])
      .filter((b) => status === 'todos' || (status === 'emprestado' ? !!openLoan(b) : (b.status ?? 'não lido') === status))
      .filter((b) => !shelf || b.prateleira?.trim() === shelf)
      .filter((b) => !needle || fold(`${b.title} ${b.author} ${b.isbn ?? ''}`).includes(needle))
      .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  }, [books, q, status, shelf]);

  if (loading) return <Loading />;
  if (!books) return <LoadError message={error!} retry={reload} />;
  return (
    <>
      <div className="head">
        <h1>Meus livros <span className="count">{books.length}</span></h1>
        <Button kind="primary" onClick={() => setForm(true)}>Adicionar livro</Button>
      </div>
      {books.length === 0 ? (
        <Empty title="Sua estante está vazia"><p>Adicione o primeiro livro pelo título ou pelo ISBN.</p></Empty>
      ) : (
        <>
          <div className="filters">
            <Search label="Buscar por título, autor ou ISBN" value={q} onChange={setQ} />
            {shelves.length > 1 && (
              <select aria-label="Prateleira" value={shelf} onChange={(e) => setShelf(e.target.value)}>
                <option value="">Todas as prateleiras</option>
                {shelves.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
            <Chips label="Situação" value={status} onChange={setStatus} options={[['todos', 'Todos'], ...STATUS, ['emprestado', 'Emprestados']]} />
          </div>
          {shown.length === 0 && <p className="muted">Nenhum livro com esses filtros.</p>}
          <ul className={shown.length <= 6 ? 'grid few' : 'grid'}>
            {shown.slice(0, limit).map((b) => {
              const loan = openLoan(b);
              return (
                <li key={b._id}>
                  <Link to={`/acervo/${b._id}`}>
                    <Cover src={b.image_url} title={b.title} />
                    <span className="bookinfo">
                    <strong>{b.title}</strong>
                    <small>{b.author}</small>
                    {loan ? <Tag tone={loan.returnDate.slice(0, 10) < today() ? 'bad' : 'warn'}>Com {loan.borrowerName}</Tag>
                      : b.status && b.status !== 'não lido' && <Tag tone={b.status === 'lido' ? 'good' : 'info'}>{b.status === 'lido' ? 'Lido' : 'Lendo'}</Tag>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {shown.length > limit && <p className="center"><Button onClick={() => setLimit(limit + STEP)}>Mostrar mais</Button></p>}
        </>
      )}
      {form && <BookDialog shelves={shelves} onClose={() => setForm(false)} onSaved={async () => { await reload(); setForm(false); }} />}
    </>
  );
}
