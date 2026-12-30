import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Chips, Cover, Empty, LoadError, Loading, Meter } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction, useLoad, useTitle } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import type { Challenge } from '../../lib/types';
import { ChallengeForm } from './ChallengeForm';
import { goalOf, isOver, progressText, whenText } from './shared';

export default function Challenges() {
  useTitle('Desafios');
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, async () => {
    const [mine, invites] = await Promise.all([api.get<Challenge[]>('/challenges/my'), api.get<Challenge[]>('/challenges/invites')]);
    return { mine, invites };
  });
  const [view, setView] = useState<'open' | 'over'>('open');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const action = useAction();
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const answer = (c: Challenge, accept: boolean) => action.run(async () => {
    await api.post(`/challenges/${c._id}/invite/respond`, { accept });
    if (accept) navigate(`/desafios/${c._id}`);
    else await reload();
  });
  const shown = data.mine.filter((c) => isOver(c) === (view === 'over'));
  return (
    <>
      <div className="head"><h1>Desafios</h1><Button kind="primary" onClick={() => setCreating(true)}>Criar desafio</Button></div>
      <Alert>{action.error}</Alert>
      {data.invites.map((c) => (
        <div key={c._id} className="note">
          <span><b>{c.creatorName}</b> convidou você para <b>{c.title}</b>. {whenText(c)}.</span>
          <span className="actions"><Button disabled={action.busy} onClick={() => void answer(c, true)}>Aceitar</Button><Button kind="quiet" disabled={action.busy} onClick={() => void answer(c, false)}>Recusar</Button></span>
        </div>
      ))}
      <Chips label="Mostrar" value={view} onChange={setView} options={[['open', 'Em andamento'], ['over', 'Encerrados']]} />
      {shown.length === 0 ? <Empty title={view === 'open' ? 'Nenhum desafio em andamento' : 'Nenhum desafio encerrado'}><p>Crie um desafio e convide seus amigos para ler junto.</p></Empty> : (
        <ul className="cards">
          {shown.map((c) => {
            const mine = c.participants.find((p) => p.userId === me)?.progressValue;
            return (
              <li key={c._id}>
                <Link to={`/desafios/${c._id}`}>
                  <span className="bookline">{c.bookTitle && <Cover src={c.bookCover ?? ''} title={c.bookTitle} size="s" />}<span className="grow"><strong>{c.title}</strong>{c.bookTitle && <small className="block">{c.bookTitle}</small>}</span></span>
                  {mine !== undefined && <Meter label={progressText(c, mine)} value={mine} max={goalOf(c)} />}
                  <small>{c.participantsCount} {c.participantsCount === 1 ? 'participante' : 'participantes'}. {whenText(c)}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {creating && <ChallengeForm onClose={() => setCreating(false)} onSaved={async (c) => { navigate(`/desafios/${c._id}`); }} />}
    </>
  );
}
