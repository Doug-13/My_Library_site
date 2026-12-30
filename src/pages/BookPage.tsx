import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookDialog, LendDialog, STATUS } from '../components/BookDialogs';
import { Alert, Button, Confirm, Cover, Empty, Field, LoadError, Loading, Meter, Select, Tag, TextArea } from '../components/ui';
import { api } from '../lib/api';
import { formatDay, today } from '../lib/dates';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { known } from '../lib/text';
import { removeFile } from '../lib/upload';
import type { JournalEntry, PersonalBook, PersonalLoan, ReadingStatus } from '../lib/types';

export default function BookPage() {
  const { bookId = '' } = useParams();
  const { _id: me } = useProfile();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(bookId, () => api.get<{ book: Omit<PersonalBook, 'loans'>; loans: PersonalLoan[] }>(`/books/${bookId}/loans`));
  const [view, setView] = useState<'edit' | 'lend' | 'delete' | null>(null);
  const action = useAction();
  useTitle(data?.book.title ?? 'Livro');
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const book: PersonalBook = { ...data.book, loans: data.loans };
  if (book.owner_id !== me) return <Empty title="Este livro não está na sua estante"><Link to="/acervo">Ver meus livros</Link></Empty>;

  const loan = book.loans.find((l) => l.status === 'Pendente');
  const saved = async () => { await reload(); setView(null); };
  const facts = [known(book.publisher), known(book.publishedDate).slice(0, 4), book.page_count ? `${book.page_count} páginas` : '', known(book.isbn) && `ISBN ${known(book.isbn)}`];
  return (
    <>
      <p className="back"><Link to="/acervo">Meus livros</Link></p>
      <section className="bookhead">
        <Cover src={book.image_url} title={book.title} size="l" />
        <div>
          <h1>{book.title}</h1>
          <p><strong>{book.author}</strong></p>
          <p className="muted">{facts.filter(Boolean).join(', ')}</p>
          <p className="tags">
            {[book.prateleira, book.genre].filter((t, i, all) => t && all.indexOf(t) === i).map((t) => <Tag key={t}>{t}</Tag>)}
            <Tag tone={book.visibility === 'public' ? 'info' : 'neutral'}>{book.visibility === 'public' ? 'Outros leitores podem ver' : 'Só você vê'}</Tag>
          </p>
          {known(book.description) && <p className="desc">{book.description}</p>}
          {book.notes && <p><b>Observações:</b> {book.notes}</p>}
          <div className="actions">
            {book.pdf_url && <a className="btn primary" href={book.pdf_url} target="_blank" rel="noreferrer">Ler PDF</a>}
            {!loan && book.book_format !== 'pdf' && <Button onClick={() => setView('lend')}>Emprestar</Button>}
            <Button onClick={() => setView('edit')}>Editar</Button>
            <Button kind="quiet" onClick={() => setView('delete')}>Excluir</Button>
          </div>
        </div>
      </section>
      {loan && (
        <div className="note late-note">
          <span>Emprestado para <b>{loan.borrowerName}</b>, volta em {formatDay(loan.returnDate)}.</span>
          <Button disabled={action.busy} onClick={() => void action.run(async () => { await api.patch(`/loans/${loan._id}`, { status: 'Devolvido' }); await reload(); })}>Registrar devolução</Button>
        </div>
      )}
      <Alert>{action.error}</Alert>
      <div className="two">
        <Reading key={`${book.status}${book.currentPage}${book.page_count}${book.rating}`} book={book} onSaved={reload} />
        <Journal bookId={bookId} />
      </div>
      {view === 'edit' && <BookDialog book={book} shelves={[]} onClose={() => setView(null)} onSaved={saved} />}
      {view === 'lend' && <LendDialog book={book} onClose={() => setView(null)} onSaved={saved} />}
      {view === 'delete' && (
        <Confirm title="Excluir livro" action="Excluir" onClose={() => setView(null)} onConfirm={async () => { await api.del(`/books/${book._id}`); await Promise.all([removeFile(book.pdf_url), removeFile(book.image_url)]); navigate('/acervo'); }}>
          <b>{book.title}</b> sai da sua estante aqui e no app. Não dá para desfazer.
        </Confirm>
      )}
    </>
  );
}

function Reading({ book, onSaved }: { book: PersonalBook; onSaved: () => Promise<void> }) {
  const total = book.page_count ?? 0;
  const [f, setF] = useState({
    status: book.status ?? 'não lido',
    page: String(book.currentPage || ''),
    start: book.readingStartDate?.slice(0, 10) ?? '',
    end: book.readingEndDate?.slice(0, 10) ?? '',
    rating: book.rating ?? 0,
    review: book.review ?? '',
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();
  const setStatus = (status: ReadingStatus) => set({
    status,
    ...(status === 'não lido' ? { page: '', start: '', end: '' } : {}),
    ...(status === 'lendo' ? { start: f.start || today(), end: '' } : {}),
    ...(status === 'lido' ? { page: total ? String(total) : f.page, end: f.end || today() } : {}),
  });
  const setPage = (page: string) => {
    const n = Number(page);
    if (total && n >= total) set({ page, status: 'lido', end: f.end || today() });
    else set({ page, ...(n > 0 ? { status: 'lendo', start: f.start || today(), end: '' } : {}) });
  };
  const save = () => run(async () => {
    await api.patch(`/reading-progress/book/${book._id}`, {
      currentPage: Number(f.page) || 0, status: f.status, review: f.review.trim(),
      readingStartDate: f.start || null, readingEndDate: f.end || null,
    });
    if (f.rating && f.rating !== book.rating) await api.put(`/books/${book._id}`, { rating: f.rating });
    await onSaved();
  });
  return (
    <section>
      <h2>Leitura</h2>
      {total > 0 && <Meter label={`Página ${book.currentPage ?? 0} de ${total}`} value={book.currentPage ?? 0} max={total} />}
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="cols">
          <Select label="Situação" value={f.status} onChange={(e) => setStatus(e.target.value as ReadingStatus)}>
            {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </Select>
          <Field label="Página em que está" type="number" min={0} max={total || undefined} value={f.page} onChange={(e) => setPage(e.target.value)} />
          <Field label="Comecei em" type="date" max={today()} value={f.start} onChange={(e) => set({ start: e.target.value })} />
          <Field label="Terminei em" type="date" min={f.start || undefined} max={today()} value={f.end} onChange={(e) => set({ end: e.target.value })} />
        </div>
        <Stars value={f.rating} onChange={(rating) => set({ rating })} />
        <TextArea label="Resenha" value={f.review} onChange={(e) => set({ review: e.target.value })} />
        <Alert>{error}</Alert>
        <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar leitura'}</Button>
      </form>
    </section>
  );
}

function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <fieldset className="stars">
      <legend>Sua nota</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={n <= value ? 'on' : ''}>
          <input type="radio" name="rating" checked={n === value} onChange={() => onChange(n)} aria-label={n === 1 ? '1 estrela' : `${n} estrelas`} />
          <span aria-hidden="true">★</span>
        </label>
      ))}
    </fieldset>
  );
}

const KINDS: [JournalEntry['type'], string][] = [['comment', 'Comentário'], ['highlight', 'Trecho'], ['scribble', 'Rabisco'], ['memory', 'Lembrança']];
const EMPTY = { type: 'comment' as JournalEntry['type'], content: '', page: '', visibility: 'private' as JournalEntry['visibility'] };

function Journal({ bookId }: { bookId: string }) {
  const { data, error, loading, reload } = useLoad(bookId, () => api.get<JournalEntry[]>(`/reading-journal/${bookId}`));
  const [f, setF] = useState(EMPTY);
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error: failed, run } = useAction();
  const [gone, setGone] = useState<JournalEntry | null>(null);
  const url = `/reading-journal/${bookId}`;
  return (
    <section>
      <h2>Diário de leitura</h2>
      <form onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api.post(url, { ...f, content: f.content.trim(), page: f.page ? Number(f.page) : undefined });
          setF(EMPTY);
          await reload();
        });
      }}>
        <TextArea label="Nova anotação" required maxLength={4000} value={f.content} onChange={(e) => set({ content: e.target.value })} />
        <div className="cols three">
          <Select label="Tipo" value={f.type} onChange={(e) => set({ type: e.target.value as JournalEntry['type'] })}>{KINDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Select>
          <Field label="Página" type="number" min={1} value={f.page} onChange={(e) => set({ page: e.target.value })} />
          <Select label="Quem vê" value={f.visibility} onChange={(e) => set({ visibility: e.target.value as JournalEntry['visibility'] })}>
            <option value="private">Só eu</option>
            <option value="public">Todos</option>
          </Select>
        </div>
        <Alert>{failed}</Alert>
        <Button type="submit" disabled={busy || !f.content.trim()}>Anotar</Button>
      </form>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : (
        <ul className="journal">
          {data.map((n) => (
            <li key={n._id}>
              <p>{n.content}</p>
              <div className="actions">
                <small>{[KINDS.find(([k]) => k === n.type)?.[1], n.page ? `página ${n.page}` : '', formatDay(n.createdAt)].filter(Boolean).join(', ')}</small>
                <Button kind="quiet" disabled={busy} onClick={() => void run(async () => { await api.patch(`${url}/${n._id}/visibility`, { visibility: n.visibility === 'public' ? 'private' : 'public' }); await reload(); })}>
                  {n.visibility === 'public' ? 'Tornar particular' : 'Tornar pública'}
                </Button>
                <Button kind="quiet" onClick={() => setGone(n)}>Excluir</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {gone && <Confirm title="Excluir anotação" action="Excluir" onClose={() => setGone(null)} onConfirm={async () => { await api.del(`${url}/${gone._id}`); await reload(); }}>A anotação sai daqui e do app.</Confirm>}
    </section>
  );
}
