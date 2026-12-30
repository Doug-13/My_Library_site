import { useState } from 'react';
import { BookLookup } from '../../components/BookLookup';
import { Alert, Button, Dialog, Field, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import type { Title } from '../../lib/types';
import { useLibrary } from './context';

const KEYS = ['title', 'author', 'isbn', 'publisher', 'publishedDate', 'category', 'description', 'image_url'] as const;
type Data = Record<(typeof KEYS)[number], string>;
const LIMITS: Record<keyof Data, number> = { title: 300, author: 300, isbn: 20, publisher: 200, publishedDate: 20, category: 80, description: 5000, image_url: 1000 };

export function TitleForm({ title, onClose, onSaved }: { title?: Title; onClose: () => void; onSaved: (t: Title) => Promise<unknown> | void }) {
  const { path } = useLibrary();
  const [f, setF] = useState(() => Object.fromEntries(KEYS.map((k) => [k, title?.[k] ?? ''])) as Data);
  const [quantity, setQuantity] = useState('1');
  const [location, setLocation] = useState('');
  const { busy, error, run } = useAction();
  const input = (k: keyof Data) => ({ value: f[k], maxLength: LIMITS[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  const save = () => run(async () => {
    const saved = title
      ? await api.patch<Title>(`${path}/titles/${title._id}`, f)
      : await api.post<Title>(`${path}/titles`, { ...f, copies: { quantity: Number(quantity), location } });
    await onSaved(saved);
  });
  return (
    <Dialog wide title={title ? 'Editar livro' : 'Cadastrar livro'} onClose={onClose}>
      {!title && (
        <BookLookup onPick={(b) => setF(Object.fromEntries(KEYS.map((k) => [k, (b[k] ?? '').slice(0, LIMITS[k])])) as Data)} />
      )}
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="cols">
          <Field label="Título" required {...input('title')} />
          <Field label="Autor" {...input('author')} />
          <Field label="ISBN" {...input('isbn')} />
          <Field label="Categoria" {...input('category')} />
          <Field label="Editora" {...input('publisher')} />
          <Field label="Publicação" {...input('publishedDate')} />
          {!title && <Field label="Exemplares" type="number" required min={1} max={100} value={quantity} onChange={(e) => setQuantity(e.target.value)} hint="Os tombos são gerados em sequência." />}
          {!title && <Field label="Localização" maxLength={80} placeholder="Ex.: Estante 3, prateleira B" value={location} onChange={(e) => setLocation(e.target.value)} />}
        </div>
        <TextArea label="Descrição" {...input('description')} />
        <Alert>{error}</Alert>
        <footer>
          <Button onClick={onClose}>Cancelar</Button>
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}
