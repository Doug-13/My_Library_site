import { useState } from 'react';
import { FollowButton, PersonRow } from '../components/people';
import { Chips, Empty, LoadError, Loading, Search } from '../components/ui';
import { api, qs } from '../lib/api';
import { useDebounced, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { Connection, Person } from '../lib/types';

type View = 'mutual' | 'following' | 'followers';
interface Similar { items: (Person & { reason: string })[] }

const NONE: Record<View, [string, string]> = {
  mutual: ['Nenhum amigo ainda', 'Quando você e outra pessoa se seguem, viram amigos.'],
  following: ['Você ainda não segue ninguém', 'Procure pelo nome ou veja as sugestões abaixo.'],
  followers: ['Ninguém segue você ainda', 'Siga outros leitores para que eles encontrem você.'],
};

export default function Friends() {
  useTitle('Amigos');
  const { _id: me } = useProfile();
  const [q, setQ] = useState('');
  const term = useDebounced(q.trim());
  const [view, setView] = useState<View>('mutual');
  const people = useLoad(me, async () =>
    (await api.get<Connection[]>(`/connections/${me}/followers-with-status`)).map((c) => c.user).filter((u) => u?._id));
  const found = useLoad(term.length >= 2 ? term : null, () => api.get<Person[]>(`/users/search${qs({ q: term })}`));
  const similar = useLoad(me, () => api.get<Similar>(`/engagement/${me}/similar-readers?limit=12`));

  if (people.loading) return <Loading />;
  if (!people.data) return <LoadError message={people.error!} retry={people.reload} />;
  const all = people.data;
  const iFollow = new Set(all.filter((p) => p.isFollowing).map((p) => p._id));
  const lists: Record<View, typeof all> = {
    mutual: all.filter((p) => p.isMutual),
    following: all.filter((p) => p.isFollowing),
    followers: all.filter((p) => p.isFollowedByMe),
  };
  const row = (p: Person, detail?: string) => (
    <PersonRow key={p._id} person={p} detail={detail}>
      <FollowButton key={String(iFollow.has(p._id))} id={p._id} following={iFollow.has(p._id)} onChange={people.reload} />
    </PersonRow>
  );
  const results = found.data?.filter((p) => p._id !== me);
  return (
    <>
      <div className="head"><h1>Amigos</h1></div>
      <div className="filters"><Search label="Procurar pessoas pelo nome" value={q} onChange={setQ} /></div>
      {term.length >= 2 ? (
        found.loading ? <Loading />
          : !results ? <LoadError message={found.error!} retry={found.reload} />
            : results.length === 0 ? <Empty title="Ninguém com esse nome" />
              : <ul className="people">{results.map((p) => row(p))}</ul>
      ) : (
        <>
          <Chips label="Lista" value={view} onChange={setView} options={[
            ['mutual', `Amigos (${lists.mutual.length})`],
            ['following', `Seguindo (${lists.following.length})`],
            ['followers', `Seguidores (${lists.followers.length})`],
          ]} />
          {lists[view].length === 0
            ? <Empty title={NONE[view][0]}><p>{NONE[view][1]}</p></Empty>
            : <ul className="people">{lists[view].map((p) => row(p))}</ul>}
          {!!similar.data?.items.length && (
            <section>
              <h2>Leitores parecidos com você</h2>
              <ul className="people">{similar.data.items.map((p) => row(p, p.reason))}</ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
