import { useMemo, useState } from 'react';
import { BookLookup } from '../components/BookLookup';
import { Alert, Button, Chips, Confirm, Cover, Dialog, Empty, Field, LoadError, Loading, Search, Select, Tag, TextArea } from '../components/ui';
import { api } from '../lib/api';
import { addDays, formatDay, today } from '../lib/dates';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { PersonalBook, ReadingStatus } from '../lib/types';

const STATUS: [ReadingStatus, string][] = [['não lido', 'Não lido'], ['lendo', 'Lendo'], ['lido', 'Lido']];
const STEP = 60;
const clean = (v?: string) => (!v || ['N/A', 'Desconhecido', 'Sem descrição'].includes(v) ? '' : v);
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const openLoan = (b: PersonalBook) => b.loans.find((l) => l.status === 'Pendente');

export default function MyBooks() {
  useTitle('Meus livros');
  const { _id: me } = useProfile();
  const { data: books, error, loading, reload } = useLoad(me, () => api.get<PersonalBook[]>(`/books/${me}/with-loans`));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<ReadingStatus | 'todos' | 'emprestado'>('todos');
  const [shelf, setShelf] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [form, setForm] = useState<PersonalBook | 'new' | null>(null);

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
        <Button kind="primary" onClick={() => setForm('new')}>Adicionar livro</Button>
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
          <ul className="grid">
            {shown.slice(0, limit).map((b) => {
              const loan = openLoan(b);
              return (
                <li key={b._id}>
                  <button type="button" onClick={() => setForm(b)}>
                    <Cover src={b.image_url} title={b.title} />
                    <strong>{b.title}</strong>
                    <small>{b.author}</small>
                    {loan ? <Tag tone={loan.returnDate.slice(0, 10) < today() ? 'bad' : 'warn'}>Com {loan.borrowerName}</Tag>
                      : b.status && b.status !== 'não lido' && <Tag tone={b.status === 'lido' ? 'good' : 'info'}>{b.status === 'lido' ? 'Lido' : 'Lendo'}</Tag>}
                  </button>
                </li>
              );
            })}
          </ul>
          {shown.length > limit && <p className="center"><Button onClick={() => setLimit(limit + STEP)}>Mostrar mais</Button></p>}
        </>
      )}
      {form && <BookDialog book={form === 'new' ? undefined : form} shelves={shelves} onClose={() => setForm(null)} onSaved={async () => { await reload(); setForm(null); }} />}
    </>
  );
}

function BookDialog({ book, shelves, onClose, onSaved }: { book?: PersonalBook; shelves: string[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [f, setF] = useState({
    title: book?.title ?? '',
    author: book?.author ?? '',
    isbn: clean(book?.isbn),
    publisher: clean(book?.publisher),
    publishedDate: clean(book?.publishedDate),
    description: clean(book?.description),
    image_url: book?.image_url ?? '',
    page_count: book?.page_count ?? 0,
    genre: book?.genre ?? '',
    prateleira: book?.prateleira ?? '',
    status: (book?.status ?? 'não lido') as ReadingStatus,
    visibility: book?.visibility ?? 'private',
    notes: book?.notes ?? '',
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();
  const [view, setView] = useState<'form' | 'lend' | 'delete'>('form');
  const loan = book && openLoan(book);

  const save = () => run(async () => {
    // Campos vazios saem do pedido ao criar, para valerem os padrões do servidor ("Outros" etc.).
    const body = book ? f : Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v !== 0));
    if (book) await api.put(`/books/${book._id}`, body);
    else await api.post('/books', { ...body, owner_id: me, book_format: 'physical' });
    await onSaved();
  });

  if (book && view === 'lend') return <LendDialog book={book} onClose={() => setView('form')} onSaved={onSaved} />;
  if (book && view === 'delete') {
    return (
      <Confirm title="Excluir livro" action="Excluir" onClose={() => setView('form')} onConfirm={async () => { await api.del(`/books/${book._id}`); await onSaved(); }}>
        <b>{book.title}</b> sai da sua estante aqui e no app. Não dá para desfazer.
      </Confirm>
    );
  }
  return (
    <Dialog wide title={book ? 'Editar livro' : 'Adicionar livro'} onClose={onClose}>
      {!book && <BookLookup onPick={({ category, ...b }) => set({ ...b, genre: category })} />}
      {loan && (
        <div className="note">
          <span>Emprestado para <b>{loan.borrowerName}</b>, volta em {formatDay(loan.returnDate)}.</span>
          <Button disabled={busy} onClick={() => run(async () => { await api.patch(`/loans/${loan._id}`, { status: 'Devolvido' }); await onSaved(); })}>Registrar devolução</Button>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="cols">
          <Field label="Título" required value={f.title} onChange={(e) => set({ title: e.target.value })} />
          <Field label="Autor" required value={f.author} onChange={(e) => set({ author: e.target.value })} />
          <Field label="Prateleira" list="shelves" value={f.prateleira} onChange={(e) => set({ prateleira: e.target.value })} />
          <Field label="Gênero" value={f.genre} onChange={(e) => set({ genre: e.target.value })} />
          <Field label="ISBN" value={f.isbn} onChange={(e) => set({ isbn: e.target.value })} />
          <Field label="Editora" value={f.publisher} onChange={(e) => set({ publisher: e.target.value })} />
          <Select label="Leitura" value={f.status} onChange={(e) => set({ status: e.target.value as ReadingStatus })}>
            {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </Select>
          <Select label="Quem pode ver" value={f.visibility} onChange={(e) => set({ visibility: e.target.value as 'public' | 'private' })}>
            <option value="private">Só eu</option>
            <option value="public">Todos no Bibliotech</option>
          </Select>
        </div>
        <datalist id="shelves">{shelves.map((s) => <option key={s} value={s} />)}</datalist>
        <TextArea label="Observações" maxLength={2000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
        <Alert>{error}</Alert>
        <footer>
          {book && <Button kind="quiet" onClick={() => setView('delete')}>Excluir</Button>}
          {book && !loan && book.book_format !== 'pdf' && <Button onClick={() => setView('lend')}>Emprestar</Button>}
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}

function LendDialog({ book, onClose, onSaved }: { book: PersonalBook; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [due, setDue] = useState(addDays(today(), 30));
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Emprestar ${book.title}`} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api.post('/loans', { idBook: book._id, borrowerName: name.trim(), loanDate: today(), returnDate: due, status: 'Pendente' });
          await onSaved();
        });
      }}>
        <Field label="Para quem" required pattern=".*\S.*" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Devolver até" type="date" required min={today()} value={due} onChange={(e) => setDue(e.target.value)} />
        <Alert>{error}</Alert>
        <footer>
          <Button onClick={onClose}>Voltar</Button>
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Emprestar'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}
