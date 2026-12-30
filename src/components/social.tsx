import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatMoment } from '../lib/dates';
import { useAction, useLoad } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { Person, PersonalBook } from '../lib/types';
import { Avatar } from './people';
import { Alert, Button, Dialog, Loading, LoadError, Select } from './ui';

/** Cabeçalho de publicação ou comentário. `author` pode vir nulo se a conta foi apagada. */
export function Byline({ author, at, children }: { author?: Person | null; at: string; children?: ReactNode }) {
  return (
    <div className="byline">
      <Avatar name={author?.nome_completo} photo={author?.foto_perfil} />
      <span className="stackd grow">
        {author ? <Link to={`/pessoas/${author._id}`}>{author.nome_completo}</Link> : <strong>Conta removida</strong>}
        <small>{formatMoment(at)}</small>
      </span>
      {children}
    </div>
  );
}

/** Escolhe um livro da própria estante. */
export function MyBookSelect({ label, value, onChange, required }: { label: string; value: string; onChange: (id: string, book?: PersonalBook) => void; required?: boolean }) {
  const { _id: me } = useProfile();
  const { data, error } = useLoad(me, () => api.get<PersonalBook[]>(`/books/${me}/with-loans`));
  const books = [...(data ?? [])].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  return (
    <>
      <Select label={label} required={required} disabled={!data} value={value} onChange={(e) => onChange(e.target.value, books.find((b) => b._id === e.target.value))}>
        <option value="">{data ? (books.length ? 'Escolha um livro' : 'Sua estante está vazia') : 'Carregando…'}</option>
        {books.map((b) => <option key={b._id} value={b._id}>{b.title}</option>)}
      </Select>
      <Alert>{error}</Alert>
    </>
  );
}

/** Convida amigos (quem segue e é seguido). `skip`: quem já participa. */
export function InviteDialog({ skip, onInvite, onClose }: { skip: string[]; onInvite: (ids: string[]) => Promise<unknown>; onClose: () => void }) {
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, () => api.get<Person[]>(`/connections/${me}/mutual-friends`));
  const [picked, setPicked] = useState<string[]>([]);
  const action = useAction();
  const friends = data?.filter((p) => !skip.includes(p._id));
  return (
    <Dialog title="Convidar amigos" onClose={onClose}>
      {loading ? <Loading /> : !friends ? <LoadError message={error!} retry={reload} /> : friends.length === 0 ? (
        <p>{data!.length ? 'Todos os seus amigos já participam.' : 'Você ainda não tem amigos por aqui. Amigos são pessoas que você segue e que seguem você.'}</p>
      ) : (
        <ul className="picklist">
          {friends.map((p) => (
            <li key={p._id}>
              <label className="check">
                <input type="checkbox" checked={picked.includes(p._id)} onChange={(e) => setPicked(e.target.checked ? [...picked, p._id] : picked.filter((id) => id !== p._id))} />
                <Avatar name={p.nome_completo} photo={p.foto_perfil} size="s" />{p.nome_completo}
              </label>
            </li>
          ))}
        </ul>
      )}
      <Alert>{action.error}</Alert>
      <footer>
        <Button onClick={onClose}>Cancelar</Button>
        <Button kind="primary" disabled={!picked.length || action.busy} onClick={() => void action.run(async () => { await onInvite(picked); onClose(); })}>{action.busy ? 'Enviando…' : 'Convidar'}</Button>
      </footer>
    </Dialog>
  );
}
