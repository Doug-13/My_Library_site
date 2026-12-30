import { useState } from 'react';
import { searchBooks } from '../lib/bookSearch';
import { useAction } from '../lib/hooks';
import type { BookInfo } from '../lib/types';
import { Alert, Button, Cover, Search } from './ui';

/** Busca por título, autor ou ISBN para preencher o cadastro. Aceita leitor de código de barras. */
export function BookLookup({ onPick }: { onPick: (book: BookInfo) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<BookInfo[] | null>(null);
  const { busy, error, run } = useAction();
  const search = () => {
    if (q.trim().length < 3) return;
    void run(async () => setResults(await searchBooks(q.trim())));
  };
  return (
    <section className="lookup">
      <div className="row">
        <Search
          label="Buscar por título, autor ou ISBN" value={q} onChange={setQ} autoFocus
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }}
        />
        <Button onClick={search} disabled={busy}>{busy ? 'Buscando…' : 'Buscar'}</Button>
      </div>
      <Alert>{error}</Alert>
      {results && !error && (results.length === 0 ? (
        <p className="muted">Nada encontrado. Preencha os dados abaixo.</p>
      ) : (
        <ul className="picks">
          {results.map((b, i) => (
            <li key={i}>
              <button type="button" onClick={() => { onPick(b); setResults(null); }}>
                <Cover src={b.image_url} title={b.title} size="s" />
                <span><strong>{b.title}</strong><small>{[b.author, b.publisher, b.publishedDate.slice(0, 4)].filter(Boolean).join(' · ')}</small></span>
              </button>
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}
