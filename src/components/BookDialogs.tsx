import { useState } from 'react';
import { api } from '../lib/api';
import { addDays, today } from '../lib/dates';
import { useAction } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { known } from '../lib/text';
import type { PersonalBook, ReadingStatus } from '../lib/types';
import { BookLookup } from './BookLookup';
import { Alert, Button, Dialog, Field, Select, TextArea } from './ui';

export const STATUS: [ReadingStatus, string][] = [['não lido', 'Não lido'], ['lendo', 'Lendo'], ['lido', 'Lido']];

export function BookDialog({ book, shelves, onClose, onSaved }: { book?: PersonalBook; shelves: string[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [f, setF] = useState({
    title: book?.title ?? '',
    author: book?.author ?? '',
    isbn: known(book?.isbn),
    publisher: known(book?.publisher),
    publishedDate: known(book?.publishedDate),
    description: known(book?.description),
    image_url: book?.image_url ?? '',
    page_count: book?.page_count ?? 0,
    genre: book?.genre ?? '',
    prateleira: book?.prateleira ?? '',
    ...(book ? {} : { status: 'não lido' as ReadingStatus }),
    visibility: book?.visibility ?? 'private',
    notes: book?.notes ?? '',
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();

  const save = () => run(async () => {
    // Campos vazios saem do pedido ao criar, para valerem os padrões do servidor ("Outros" etc.).
    const body = book ? f : Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v !== 0));
    if (book) await api.put(`/books/${book._id}`, body);
    else await api.post('/books', { ...body, owner_id: me, book_format: 'physical' });
    await onSaved();
  });

  return (
    <Dialog wide title={book ? 'Editar livro' : 'Adicionar livro'} onClose={onClose}>
      {!book && <BookLookup onPick={({ category, ...b }) => set({ ...b, genre: category })} />}
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="cols">
          <Field label="Título" required value={f.title} onChange={(e) => set({ title: e.target.value })} />
          <Field label="Autor" required value={f.author} onChange={(e) => set({ author: e.target.value })} />
          <Field label="Prateleira" list="shelves" value={f.prateleira} onChange={(e) => set({ prateleira: e.target.value })} />
          <Field label="Gênero" value={f.genre} onChange={(e) => set({ genre: e.target.value })} />
          <Field label="ISBN" value={f.isbn} onChange={(e) => set({ isbn: e.target.value })} />
          <Field label="Editora" value={f.publisher} onChange={(e) => set({ publisher: e.target.value })} />
          <Field label="Total de páginas" type="number" min={0} value={f.page_count || ''} onChange={(e) => set({ page_count: Number(e.target.value) })} />
          {!book && (
            <Select label="Leitura" value={f.status} onChange={(e) => set({ status: e.target.value as ReadingStatus })}>
              {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </Select>
          )}
          <Select label="Quem pode ver" value={f.visibility} onChange={(e) => set({ visibility: e.target.value as 'public' | 'private' })}>
            <option value="private">Só eu</option>
            <option value="public">Todos no Bibliotech</option>
          </Select>
        </div>
        <datalist id="shelves">{shelves.map((s) => <option key={s} value={s} />)}</datalist>
        <TextArea label="Observações" maxLength={2000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
        <Alert>{error}</Alert>
        <footer>
          <Button onClick={onClose}>Cancelar</Button>
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}

export function LendDialog({ book, onClose, onSaved }: { book: PersonalBook; onClose: () => void; onSaved: () => Promise<void> }) {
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
