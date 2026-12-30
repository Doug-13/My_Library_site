import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../../components/people';
import { Byline, InviteDialog } from '../../components/social';
import { Alert, Button, Chips, Confirm, Cover, Empty, Field, LoadError, Loading, Meter, Tag, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { formatDay } from '../../lib/dates';
import { useAction, useLoad, useTitle } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import type { Challenge, ChallengePost, Person } from '../../lib/types';
import { ChallengeForm } from './ChallengeForm';
import { goalOf, isOver, progressText, unitOf, whenText } from './shared';

interface Place { userId: string; progressValue: number; position: number; name: string; photo: string | null }

async function load(id: string) {
  const [challenge, posts, ranking] = await Promise.all([
    api.get<Challenge>(`/challenges/${id}`),
    api.get<ChallengePost[]>(`/challenges/${id}/posts`),
    api.get<{ userId: string; progressValue: number; position: number }[]>(`/challenges/${id}/ranking`),
  ]);
  // O ranking vem sem nomes, e o desafio só traz os 5 primeiros: buscamos os que faltam.
  const known = new Map(challenge.participants.map((p) => [p.userId, p]));
  const places: Place[] = await Promise.all(ranking.map(async (r) => {
    const p = known.get(r.userId);
    if (p) return { ...r, name: p.name, photo: p.photo };
    const user = await api.get<Person>(`/users/id/${r.userId}`).catch(() => null);
    return { ...r, name: user?.nome_completo ?? 'Leitor', photo: user?.foto_perfil ?? null };
  }));
  return { challenge, posts, places };
}

export default function ChallengePage() {
  const { challengeId = '' } = useParams();
  const { _id: me } = useProfile();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(challengeId, () => load(challengeId));
  const [dialog, setDialog] = useState<'edit' | 'invite' | 'leave' | null>(null);
  const [gone, setGone] = useState<ChallengePost | null>(null);
  const [note, setNote] = useState('');
  useTitle(data?.challenge.title ?? 'Desafio');
  if (loading) return <Loading />;
  if (!data) {
    return (
      <>
        <LoadError message={error!} retry={reload} />
        <p className="center">Se você foi convidado, <Link to="/desafios">aceite o convite em Desafios</Link>.</p>
      </>
    );
  }
  const { challenge: c, posts, places } = data;
  const creator = c.creatorId === me;
  const goal = goalOf(c);
  const together = c.mode === 'collaborative';
  const sum = places.reduce((n, p) => n + p.progressValue, 0);
  const url = `/challenges/${c._id}`;
  return (
    <>
      <p className="back"><Link to="/desafios">Desafios</Link></p>
      <section className="bookhead">
        {c.bookTitle && <Cover src={c.bookCover ?? ''} title={c.bookTitle} size="l" />}
        <div>
          <h1>{c.title}</h1>
          {c.bookTitle && <p><strong>{c.bookTitle}</strong>{c.bookAuthor && `, ${c.bookAuthor}`}</p>}
          <p className="tags"><Tag tone={isOver(c) ? 'neutral' : 'good'}>{whenText(c)}</Tag><Tag>{together ? 'Todos juntos' : 'Com ranking'}</Tag></p>
          <p className="muted">Criado por {creator ? 'você' : c.creatorName}, de {formatDay(c.startDate)} a {formatDay(c.endDate)}.</p>
          {c.description && <p className="about">{c.description}</p>}
          <div className="actions">
            {creator && <Button onClick={() => setDialog('invite')}>Convidar amigos</Button>}
            {creator && <Button onClick={() => setDialog('edit')}>Editar</Button>}
            {!creator && <Button kind="quiet" onClick={() => setDialog('leave')}>Sair do desafio</Button>}
          </div>
          {note && <p role="status">{note}</p>}
        </div>
      </section>
      <div className="two">
        <section>
          <h2>{together ? 'Progresso do grupo' : 'Ranking'}</h2>
          {together && <Meter big label={`${sum} ${unitOf(c, sum)} no total`} value={sum} max={goal * places.length} />}
          <ol className="ranking">
            {places.map((p) => (
              <li key={p.userId} className={p.userId === me ? 'mine' : ''}>
                {!together && <b className="num">{p.position}</b>}
                <Avatar name={p.name} photo={p.photo} />
                <span className="grow"><strong>{p.userId === me ? 'Você' : p.name}</strong><Meter label={progressText(c, p.progressValue)} value={p.progressValue} max={goal} /></span>
              </li>
            ))}
          </ol>
        </section>
        <section className="feed">
          <h2>Conversa</h2>
          <NewPost challenge={c} url={`${url}/posts`} onSaved={reload} />
          {posts.length === 0 ? <Empty title="Nada publicado ainda" /> : (
            <ul>
              {posts.map((p) => p.type === 'system' ? <li key={p._id} className="system"><small>{p.content} {formatDay(p.createdAt)}</small></li> : (
                <li key={p._id} className="post">
                  <Byline author={p.userId} at={p.createdAt}>{(p.userId?._id === me || creator) && <Button kind="quiet" onClick={() => setGone(p)}>Excluir</Button>}</Byline>
                  {!!p.progressValue && <p><Tag tone="good">Mais {p.progressValue} {unitOf(c, p.progressValue)}</Tag></p>}
                  {p.type === 'review' && <p><Tag>Resenha</Tag></p>}
                  <p className="said">{p.content}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {dialog === 'edit' && <ChallengeForm challenge={c} onClose={() => setDialog(null)} onSaved={async () => { await reload(); setDialog(null); }} />}
      {dialog === 'invite' && <InviteDialog skip={places.map((p) => p.userId)} onClose={() => setDialog(null)} onInvite={async (userIds) => { await api.post(`${url}/invite`, { userIds }); setNote('Convites enviados.'); await reload(); }} />}
      {dialog === 'leave' && <Confirm title="Sair do desafio" action="Sair do desafio" onClose={() => setDialog(null)} onConfirm={async () => { await api.post(`${url}/leave`); navigate('/desafios'); }}>Você deixa de aparecer no ranking e, para voltar, precisa de outro convite.</Confirm>}
      {gone && <Confirm title="Excluir publicação" action="Excluir" onClose={() => setGone(null)} onConfirm={async () => { await api.del(`${url}/posts/${gone._id}`); await reload(); }}>{gone.type === 'progress' ? 'O progresso somado por ela também é descontado.' : 'A publicação some para todos.'}</Confirm>}
    </>
  );
}

function NewPost({ challenge, url, onSaved }: { challenge: Challenge; url: string; onSaved: () => Promise<void> }) {
  const [type, setType] = useState<'progress' | 'commentary' | 'review'>('progress');
  const [text, setText] = useState('');
  const [n, setN] = useState('');
  const { busy, error, run } = useAction();
  const progress = type === 'progress';
  const unit = unitOf(challenge, 2);
  return (
    <form className="newpost" onSubmit={(e) => {
      e.preventDefault();
      void run(async () => {
        await api.post(url, { type, content: text.trim() || `Li mais ${n} ${unitOf(challenge, Number(n))}.`, ...(progress ? { progressValue: Number(n) } : {}) });
        setText('');
        setN('');
        await onSaved();
      });
    }}>
      <Chips label="Tipo de publicação" value={type} onChange={setType} options={[['progress', 'Progresso'], ['commentary', 'Comentário'], ['review', 'Resenha']]} />
      {progress && <Field label={challenge.type === 'group_reading' ? 'Páginas lidas desde a última vez' : 'Livros terminados desde a última vez'} hint={`Este número soma às ${unit === 'livros' ? 'suas leituras' : 'suas páginas'} no desafio.`} type="number" required min={1} value={n} onChange={(e) => setN(e.target.value)} />}
      <TextArea label={progress ? 'Comentário, se quiser' : 'Texto'} required={!progress} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} />
      <Alert>{error}</Alert>
      <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Publicando…' : 'Publicar'}</Button>
    </form>
  );
}
