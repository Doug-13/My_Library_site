import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PersonRow } from '../../components/people';
import { InviteDialog } from '../../components/social';
import { Alert, Button, Chips, Confirm, Dialog, Empty, LoadError, Loading, Pager, Tag, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction, useLoad, useTitle } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import type { Community, CommunityRole, Paged, Person } from '../../lib/types';
import { CommunityForm } from './CommunityForm';
import { Posts } from './Posts';

const ROLE: Record<CommunityRole, string> = { owner: 'Dono', moderator: 'Moderador', member: 'Membro' };
interface MemberRow { _id: string; userId: Person | null; role: CommunityRole }
interface JoinRequest { _id: string; userId: Person | null; answers?: string[] }

export default function CommunityPage() {
  const { communityId = '' } = useParams();
  const { _id: me } = useProfile();
  const navigate = useNavigate();
  const { data: c, error, loading, reload } = useLoad(communityId, () => api.get<Community>(`/communities/${communityId}`));
  const [view, setView] = useState<'posts' | 'members' | 'requests'>('posts');
  const [dialog, setDialog] = useState<'edit' | 'invite' | 'leave' | 'delete' | 'join' | null>(null);
  const [note, setNote] = useState('');
  const action = useAction();
  useTitle(c?.name ?? 'Comunidade');
  if (loading) return <Loading />;
  if (!c) return <LoadError message={error!} retry={reload} />;

  const role = c.membership?.role;
  const manager = role === 'owner' || role === 'moderator';
  const tab = view === 'requests' && !manager ? 'posts' : view;
  const close = () => setDialog(null);
  const join = async (answers?: string[]) => {
    const { mode } = await api.post<{ mode: 'joined' | 'request_sent' }>(`/communities/${c._id}/join`, { answers });
    setNote(mode === 'joined' ? '' : 'Pedido enviado. Você recebe um aviso quando for aprovado.');
    await reload();
  };
  const leave = async () => { await api.post(`/communities/${c._id}/leave`); await reload(); };
  return (
    <>
      <p className="back"><Link to="/comunidades">Comunidades</Link></p>
      {c.coverImage && <img className="banner" src={c.coverImage} alt="" />}
      <div className="head">
        <h1>{c.name}</h1>
        <div className="actions">
          {role && <Button onClick={() => setDialog('invite')}>Convidar</Button>}
          {role === 'owner' && <Button onClick={() => setDialog('edit')}>Editar</Button>}
          {role === 'owner' && <Button kind="quiet" onClick={() => setDialog('delete')}>Excluir</Button>}
          {role && role !== 'owner' && <Button kind="quiet" onClick={() => setDialog('leave')}>Sair da comunidade</Button>}
          {!role && !note && (
            <Button kind="primary" disabled={action.busy} onClick={() => (c.type !== 'open' && c.joinQuestions?.length ? setDialog('join') : void action.run(() => join()))}>
              {c.type === 'open' ? 'Participar' : 'Pedir para entrar'}
            </Button>
          )}
        </div>
      </div>
      <p className="about">{c.description}</p>
      <p className="tags">{c.category && <Tag>{c.category}</Tag>}<Tag>{c.memberCount} {c.memberCount === 1 ? 'membro' : 'membros'}</Tag>{c.type !== 'open' && <Tag>Entrada com aprovação</Tag>}</p>
      {!!c.rules?.length && <details><summary>Regras</summary><ol className="rules">{c.rules.map((r, i) => <li key={i}>{r}</li>)}</ol></details>}
      <Alert>{action.error}</Alert>
      {note && <p role="status" className="note">{note}</p>}

      {role || c.type === 'open' ? (
        <>
          <Chips label="Ver" value={tab} onChange={setView} options={[['posts', 'Conversa'], ['members', 'Membros'], ...(manager && c.type !== 'open' ? [['requests', 'Pedidos'] as ['requests', string]] : [])]} />
          {tab === 'posts' ? <Posts community={c} manager={manager} /> : tab === 'members' ? <Members community={c} role={role} onChange={reload} /> : <Requests community={c} onChange={reload} />}
        </>
      ) : <Empty title="Conversa só para membros"><p>Peça para entrar e veja as publicações.</p></Empty>}

      {dialog === 'edit' && <CommunityForm community={c} onClose={close} onSaved={async () => { await reload(); close(); }} />}
      {dialog === 'join' && <JoinDialog questions={c.joinQuestions!} onClose={close} onSend={join} />}
      {dialog === 'invite' && (
        <InviteDialog skip={[]} onClose={close} onInvite={async (ids) => {
          const sent = await Promise.allSettled(ids.map((targetUserId) => api.post(`/communities/${c._id}/invite`, { userId: me, targetUserId })));
          const failed = sent.find((r) => r.status === 'rejected');
          if (failed && ids.length === 1) throw failed.reason;
          const ok = sent.filter((r) => r.status === 'fulfilled').length;
          setNote(ok === ids.length ? 'Convites enviados.' : `${ok} de ${ids.length} convites enviados. Os outros já participam ou não puderam ser convidados.`);
        }} />
      )}
      {dialog === 'leave' && <Confirm title="Sair da comunidade" action="Sair da comunidade" onClose={close} onConfirm={leave}>{c.type === 'open' ? 'Você pode voltar quando quiser.' : 'Para voltar, será preciso pedir aprovação de novo.'}</Confirm>}
      {dialog === 'delete' && <Confirm title="Excluir comunidade" action="Excluir" onClose={close} onConfirm={async () => { await api.del(`/communities/${c._id}`); navigate('/comunidades'); }}><b>{c.name}</b> e suas conversas somem para todos os membros. Não dá para desfazer.</Confirm>}
    </>
  );
}

function JoinDialog({ questions, onSend, onClose }: { questions: string[]; onSend: (answers: string[]) => Promise<void>; onClose: () => void }) {
  const [answers, setAnswers] = useState(questions.map(() => ''));
  const { busy, error, run } = useAction();
  return (
    <Dialog title="Pedir para entrar" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await onSend(answers); onClose(); }); }}>
        {questions.map((q, i) => <TextArea key={i} label={q} required value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} />)}
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>Enviar pedido</Button></footer>
      </form>
    </Dialog>
  );
}

function Members({ community, role, onChange }: { community: Community; role?: CommunityRole; onChange: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [page, setPage] = useState(1);
  const url = `/communities/${community._id}/members`;
  const { data, error, loading, reload } = useLoad(`${url}${page}`, () => api.get<Paged<MemberRow>>(`${url}?page=${page}&limit=50`));
  const [out, setOut] = useState<Person | null>(null);
  const action = useAction();
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  return (
    <>
      <Alert>{action.error}</Alert>
      <ul className="people">
        {data.data.filter((m) => m.userId).map((m) => {
          const person = m.userId!;
          // Moderador só mexe em membro comum; dono mexe em todos menos em si.
          const can = person._id !== me && m.role !== 'owner' && (role === 'owner' || (role === 'moderator' && m.role === 'member'));
          return (
            <PersonRow key={m._id} person={person} detail={ROLE[m.role]}>
              {can && role === 'owner' && (
                <Button kind="quiet" disabled={action.busy} onClick={() => void action.run(async () => { await api.patch(`${url}/${person._id}/role`, { role: m.role === 'moderator' ? 'member' : 'moderator' }); await reload(); })}>
                  {m.role === 'moderator' ? 'Tirar moderação' : 'Tornar moderador'}
                </Button>
              )}
              {can && <Button kind="quiet" onClick={() => setOut(person)}>Remover</Button>}
            </PersonRow>
          );
        })}
      </ul>
      <Pager page={page} pageSize={data.meta.limit} total={data.meta.total} onPage={setPage} />
      {out && <Confirm title="Remover membro" action="Remover" onClose={() => setOut(null)} onConfirm={async () => { await api.del(`${url}/${out._id}`); await Promise.all([reload(), onChange()]); }}><b>{out.nome_completo}</b> sai da comunidade.</Confirm>}
    </>
  );
}

function Requests({ community, onChange }: { community: Community; onChange: () => Promise<void> }) {
  const url = `/communities/${community._id}/requests`;
  const { data, error, loading, reload } = useLoad(url, () => api.get<JoinRequest[]>(`${url}/pending`));
  const action = useAction();
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const answer = (r: JoinRequest, status: 'approved' | 'rejected') => action.run(async () => { await api.patch(`${url}/${r._id}/review`, { status }); await Promise.all([reload(), onChange()]); });
  return (
    <>
      <Alert>{action.error}</Alert>
      {data.length === 0 ? <Empty title="Nenhum pedido esperando" /> : (
        <ul className="people">
          {data.filter((r) => r.userId).map((r) => (
            <PersonRow key={r._id} person={r.userId!} detail={r.answers?.filter(Boolean).join(' | ')}>
              <Button disabled={action.busy} onClick={() => void answer(r, 'approved')}>Aprovar</Button>
              <Button kind="quiet" disabled={action.busy} onClick={() => void answer(r, 'rejected')}>Recusar</Button>
            </PersonRow>
          ))}
        </ul>
      )}
    </>
  );
}
