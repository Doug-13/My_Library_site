import { useState } from 'react';
import { Byline, MyBookSelect } from '../../components/social';
import { Alert, Button, Chips, Confirm, Cover, Empty, Field, LoadError, Loading, Meter, Pager, Select, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { formatMoment } from '../../lib/dates';
import { useAction, useLoad } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import type { Community, CommunityPost, Paged, PostComment } from '../../lib/types';

const PER_PAGE = 10;

export function Posts({ community, manager }: { community: Community; manager: boolean }) {
  const [page, setPage] = useState(1);
  const { _id: me } = useProfile();
  const url = `/communities/${community._id}/posts`;
  const { data, error, loading, reload } = useLoad(`${url}${page}`, () => api.get<Paged<CommunityPost>>(`${url}?page=${page}&limit=${PER_PAGE}&userId=${me}`));
  const member = !!community.membership;
  return (
    <div className="feed">
      {member && <NewPost url={url} onSaved={async () => { if (page === 1) await reload(); else setPage(1); }} />}
      <div>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : data.data.length === 0 ? <Empty title="Nenhuma publicação ainda" /> : (
        <>
          <ul>{data.data.map((p) => <Post key={p._id} post={p} url={`${url}/${p._id}`} member={member} manager={manager} onChange={reload} />)}</ul>
          <Pager page={page} pageSize={PER_PAGE} total={data.meta.total} onPage={setPage} />
        </>
      )}
      </div>
    </div>
  );
}

const BLANK = { type: 'text' as CommunityPost['type'], content: '', bookId: '', currentPage: '', totalPages: 0, options: ['', ''], pollDuration: '3d' };

function NewPost({ url, onSaved }: { url: string; onSaved: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [f, setF] = useState(BLANK);
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();
  const withBook = f.type === 'book' || f.type === 'progress';
  const save = () => run(async () => {
    await api.post(url, {
      userId: me, type: f.type, content: f.content.trim(),
      ...(withBook ? { bookId: f.bookId } : {}),
      ...(f.type === 'progress' ? { currentPage: Number(f.currentPage), totalPages: f.totalPages || undefined } : {}),
      ...(f.type === 'poll' ? { pollOptions: f.options.map((o) => o.trim()).filter(Boolean), pollDuration: f.pollDuration } : {}),
    });
    setF({ ...BLANK, options: ['', ''] });
    await onSaved();
  });
  return (
    <form className="newpost" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <Chips label="Tipo de publicação" value={f.type} onChange={(type) => set({ type })} options={[['text', 'Texto'], ['book', 'Livro'], ['progress', 'Progresso'], ['poll', 'Enquete']]} />
      {withBook && <MyBookSelect label="Livro" required value={f.bookId} onChange={(bookId, b) => set({ bookId, currentPage: b?.currentPage ? String(b.currentPage) : '', totalPages: b?.page_count ?? 0 })} />}
      {f.type === 'progress' && <Field label={f.totalPages ? `Página em que está, de ${f.totalPages}` : 'Página em que está'} type="number" required min={1} max={f.totalPages || undefined} value={f.currentPage} onChange={(e) => set({ currentPage: e.target.value })} />}
      <TextArea label={f.type === 'poll' ? 'Pergunta' : f.type === 'text' ? 'O que você quer contar?' : 'Comentário'} required={f.type === 'text' || f.type === 'poll'} maxLength={3000} value={f.content} onChange={(e) => set({ content: e.target.value })} />
      {f.type === 'poll' && (
        <div className="cols">
          {f.options.map((o, i) => <Field key={i} label={`Opção ${i + 1}`} required={i < 2} maxLength={100} value={o} onChange={(e) => set({ options: f.options.map((x, j) => (j === i ? e.target.value : x)) })} />)}
          <Select label="Duração" value={f.pollDuration} onChange={(e) => set({ pollDuration: e.target.value })}><option value="1d">1 dia</option><option value="3d">3 dias</option><option value="7d">7 dias</option><option value="none">Sem prazo</option></Select>
        </div>
      )}
      <Alert>{error}</Alert>
      <div className="actions">
        <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Publicando…' : 'Publicar'}</Button>
        {f.type === 'poll' && f.options.length < 5 && <Button kind="quiet" onClick={() => set({ options: [...f.options, ''] })}>Mais uma opção</Button>}
      </div>
    </form>
  );
}

function Post({ post, url, member, manager, onChange }: { post: CommunityPost; url: string; member: boolean; manager: boolean; onChange: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const [talk, setTalk] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const like = useLoad(member ? `${url}/like` : null, () => api.get<{ liked: boolean; likesCount: number }>(`${url}/like`));
  const { busy, error, run } = useAction();
  const mine = post.authorId?._id === me;
  const likes = like.data?.likesCount ?? post.likesCount;
  return (
    <li className="post">
      <Byline author={post.authorId} at={post.createdAt}>
        {mine && editing === null && <Button kind="quiet" onClick={() => setEditing(post.content)}>Editar</Button>}
        {(mine || manager) && <Button kind="quiet" onClick={() => setGone(true)}>Excluir</Button>}
      </Byline>
      {editing === null ? post.content && <p className="said">{post.content}</p> : (
        <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.patch(url, { content: editing.trim() }); setEditing(null); await onChange(); }); }}>
          <TextArea label="Texto" required maxLength={3000} value={editing} onChange={(e) => setEditing(e.target.value)} />
          <div className="actions"><Button kind="primary" type="submit" disabled={busy}>Salvar</Button><Button onClick={() => setEditing(null)}>Cancelar</Button></div>
        </form>
      )}
      {post.bookId && (
        <div className="bookline"><Cover src={post.bookId.image_url} title={post.bookId.title} size="s" />
          <span className="grow"><strong>{post.bookId.title}</strong><small className="block">{post.bookId.author}</small>
            {post.type === 'progress' && (post.totalPages ? <Meter label={`Página ${post.currentPage} de ${post.totalPages}`} value={post.currentPage ?? 0} max={post.totalPages} /> : <small>Página {post.currentPage}</small>)}
          </span>
        </div>
      )}
      {post.type === 'poll' && <Poll post={post} url={url} member={member} onChange={onChange} />}
      <Alert>{error}</Alert>
      <div className="actions">
        <Button kind="quiet" aria-pressed={!!like.data?.liked} disabled={!member || busy} onClick={() => void run(async () => { await api.post(`${url}/like`); await like.reload(); })}>
          {like.data?.liked ? '♥ Curtido' : '♡ Curtir'}{likes > 0 && ` (${likes})`}
        </Button>
        <Button kind="quiet" aria-expanded={talk} onClick={() => setTalk(!talk)}>Comentários{post.commentsCount > 0 && ` (${post.commentsCount})`}</Button>
      </div>
      {talk && <Comments url={`${url}/comments`} member={member} manager={manager} onChange={onChange} />}
      {gone && <Confirm title="Excluir publicação" action="Excluir" onClose={() => setGone(false)} onConfirm={async () => { await api.del(url); await onChange(); }}>A publicação some para todos.</Confirm>}
    </li>
  );
}

function Poll({ post, url, member, onChange }: { post: CommunityPost; url: string; member: boolean; onChange: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  const options = post.pollOptions ?? [];
  const total = options.reduce((sum, o) => sum + o.votes, 0);
  const over = !!post.pollEndsAt && new Date(post.pollEndsAt) < new Date();
  return (
    <div className="poll">
      {options.map((o) => (
        <button key={o.id} type="button" disabled={!member || over || busy} aria-pressed={post.userVote === o.id} onClick={() => void run(async () => { await api.post(`${url}/poll/vote`, { optionId: o.id }); await onChange(); })}>
          <Meter label={`${o.text}${post.userVote === o.id ? ' (seu voto)' : ''}`} note={total ? `${Math.round((o.votes / total) * 100)}%` : undefined} value={o.votes} max={total} />
        </button>
      ))}
      <small>{total} {total === 1 ? 'voto' : 'votos'}{post.pollEndsAt && (over ? ', encerrada' : `, até ${formatMoment(post.pollEndsAt)}`)}</small>
      <Alert>{error}</Alert>
    </div>
  );
}

function Comments({ url, member, manager, onChange }: { url: string; member: boolean; manager: boolean; onChange: () => Promise<void> }) {
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(url, () => api.get<Paged<PostComment>>(`${url}?limit=100`));
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  const action = useAction();
  const changed = () => Promise.all([reload(), onChange()]);
  const line = (c: PostComment, parent?: PostComment) => (
    <div className="comment">
      <Byline author={c.authorId} at={c.createdAt}>
        {member && !parent && <Button kind="quiet" onClick={() => setReplyTo(c)}>Responder</Button>}
        {(c.authorId?._id === me || manager) && <Button kind="quiet" disabled={action.busy} onClick={() => void action.run(async () => { await api.del(`${url}/${c._id}`); await changed(); })}>Excluir</Button>}
      </Byline>
      <p className="said">{c.content}</p>
    </div>
  );
  return (
    <div className="talk">
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : (
        <ul>{data.data.map((c) => <li key={c._id}>{line(c)}{!!c.replies?.length && <ul>{c.replies.map((r) => <li key={r._id}>{line(r, c)}</li>)}</ul>}</li>)}</ul>
      )}
      {member && (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); void action.run(async () => { await api.post(url, { content: text.trim(), parentId: replyTo?._id }); setText(''); setReplyTo(null); await changed(); }); }}>
          <Field label={replyTo ? `Resposta para ${replyTo.authorId?.nome_completo ?? 'comentário'}` : 'Seu comentário'} required maxLength={1000} pattern=".*\S.*" value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" disabled={action.busy}>Comentar</Button>
          {replyTo && <Button kind="quiet" onClick={() => setReplyTo(null)}>Não responder</Button>}
        </form>
      )}
      <Alert>{action.error}</Alert>
    </div>
  );
}
