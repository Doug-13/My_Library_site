import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar, FollowButton } from '../components/people';
import { Alert, Button, Cover, Dialog, Empty, LoadError, Loading, Search, Tag } from '../components/ui';
import { api } from '../lib/api';
import { formatDay } from '../lib/dates';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import { fold, known } from '../lib/text';
import type { JournalEntry, PersonalBook, Person, Summary } from '../lib/types';

interface FollowStatus { isFollowing: boolean; isFollowedBack: boolean }

export default function PersonPage() {
  const { personId = '' } = useParams();
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(personId, async () => {
    const [person, status, summary] = await Promise.all([
      api.get<Person>(`/users/id/${personId}`),
      api.get<FollowStatus>(`/connections/${me}/follow-status/${personId}`),
      api.get<Summary>(`/gamification/summary/${personId}`).catch(() => null),
    ]);
    const shelf = person.visibilidade_biblioteca ?? 'public';
    const allowed = personId === me || shelf === 'public' || (shelf === 'friends' && status.isFollowing && status.isFollowedBack);
    const books = allowed ? await api.get<PersonalBook[]>(`/books/public/${personId}`) : null;
    return { person, status, summary, books, shelf };
  });
  useTitle(data?.person.nome_completo ?? 'Leitor');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<PersonalBook | null>(null);

  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const { person, status, summary, books, shelf } = data;
  const shown = (books ?? []).filter((b) => fold(`${b.title} ${b.author}`).includes(fold(q.trim())));
  return (
    <>
      <p className="back"><Link to="/amigos">Amigos</Link></p>
      <div className="personhead">
        <Avatar name={person.nome_completo} photo={person.foto_perfil} size="l" />
        <div>
          <h1>{person.nome_completo}</h1>
          <p className="muted">
            {status.isFollowing && status.isFollowedBack ? 'Vocês são amigos' : status.isFollowedBack ? 'Segue você' : ''}
          </p>
          {person.sobremim && <p>{person.sobremim}</p>}
          {!!person.generos_favoritos?.length && <p className="tags">{person.generos_favoritos.map((g) => <Tag key={g}>{g}</Tag>)}</p>}
          {summary && <p className="num">{summary.booksCompleted} lidos, {summary.points} pontos</p>}
        </div>
        <FollowButton key={String(status.isFollowing)} id={person._id} following={status.isFollowing} onChange={reload} />
      </div>
      <section>
        <div className="head">
          <h2>Estante {books && <span className="count">{books.length}</span>}</h2>
        </div>
        {!books ? (
          <Empty title="Estante fechada"><p>{shelf === 'friends' ? 'Só amigos podem ver. Vocês precisam seguir um ao outro.' : 'Esta pessoa preferiu não mostrar os livros.'}</p></Empty>
        ) : books.length === 0 ? <Empty title="Nenhum livro público" /> : (
          <>
            {books.length > 12 && <div className="filters"><Search label="Buscar nesta estante" value={q} onChange={setQ} /></div>}
            <ul className="grid">
              {shown.map((b) => (
                <li key={b._id}>
                  <button type="button" onClick={() => setOpen(b)}>
                    <Cover src={b.image_url} title={b.title} />
                    <strong>{b.title}</strong>
                    <small>{b.author}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {open && <FriendBook book={open} owner={person} onClose={() => setOpen(null)} />}
    </>
  );
}

function FriendBook({ book, owner, onClose }: { book: PersonalBook; owner: Person; onClose: () => void }) {
  const { _id: me } = useProfile();
  const notes = useLoad(book._id, () => api.get<JournalEntry[]>(`/reading-journal/public/${book._id}`));
  const { busy, error, run } = useAction();
  const [asked, setAsked] = useState(false);
  const ask = () => run(async () => {
    await api.post('/notifications', { recipient_id: owner._id, user_id: me, book_id: book._id, messageType: 'loanRequest' });
    setAsked(true);
  });
  return (
    <Dialog wide title={book.title} onClose={onClose}>
      <div className="bookhead">
        <Cover src={book.image_url} title={book.title} size="l" />
        <div>
          <p><strong>{book.author}</strong></p>
          <p className="muted">{[known(book.publisher), known(book.publishedDate).slice(0, 4), book.page_count ? `${book.page_count} páginas` : ''].filter(Boolean).join(', ')}</p>
          {known(book.description) && <p className="desc">{book.description}</p>}
        </div>
      </div>
      {!!notes.data?.length && (
        <>
          <h3>Anotações públicas</h3>
          <ul className="journal">{notes.data.map((n) => <li key={n._id}><p>{n.content}</p><small>{[n.page ? `Página ${n.page}` : '', formatDay(n.createdAt)].filter(Boolean).join(', ')}</small></li>)}</ul>
        </>
      )}
      <Alert>{error}</Alert>
      {asked && <p role="status">Pedido enviado para {owner.nome_completo}.</p>}
      <footer>
        <Button onClick={onClose}>Fechar</Button>
        {owner._id !== me && book.book_format !== 'pdf' && !asked && <Button kind="primary" disabled={busy} onClick={() => void ask()}>{busy ? 'Enviando…' : 'Pedir emprestado'}</Button>}
      </footer>
    </Dialog>
  );
}
