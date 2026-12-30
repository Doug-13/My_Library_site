import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAction } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { Person } from '../lib/types';
import { Alert, Button } from './ui';

export function Avatar({ name, photo, size = 'm' }: { name?: string; photo?: string | null; size?: 's' | 'm' | 'l' }) {
  const url = photo?.replace(/^http:/, 'https:');
  return (
    <span className={`avatar ${size}`} aria-hidden="true">
      {(name?.trim()[0] ?? '?').toUpperCase()}
      {url && <img key={url} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
}

export function PersonRow({ person, detail, children }: { person: Person; detail?: ReactNode; children?: ReactNode }) {
  return (
    <li>
      <Link to={`/pessoas/${person._id}`}>
        <Avatar name={person.nome_completo} photo={person.foto_perfil} />
        <span className="stackd"><strong>{person.nome_completo}</strong>{detail && <small>{detail}</small>}</span>
      </Link>
      {children}
    </li>
  );
}

export function FollowButton({ id, following, onChange }: { id: string; following: boolean; onChange?: () => unknown }) {
  const { _id: me } = useProfile();
  const [on, setOn] = useState(following);
  const { busy, error, run } = useAction();
  if (id === me) return null;
  const toggle = () => run(async () => {
    if (on) await api.del(`/connections/${me}/${id}`);
    else {
      await api.post('/connections', { follower: me, following: id });
      // O aviso é um extra: se falhar, a pessoa já está sendo seguida.
      await api.post('/notifications', { recipient_id: id, user_id: me, messageType: 'newFollower' }).catch(() => {});
    }
    setOn(!on);
    await onChange?.();
  });
  return (
    <span className="follow">
      <Button kind={on ? 'plain' : 'primary'} disabled={busy} onClick={() => void toggle()}>{busy ? 'Aguarde…' : on ? 'Deixar de seguir' : 'Seguir'}</Button>
      <Alert>{error}</Alert>
    </span>
  );
}
