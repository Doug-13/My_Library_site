import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Chips, Empty, LoadError, Loading, Search, Tag } from '../../components/ui';
import { api, qs } from '../../lib/api';
import { useLoad, useTitle } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import { fold } from '../../lib/text';
import type { Community, Paged } from '../../lib/types';
import { CommunityForm } from './CommunityForm';

/** A API entrega 50 por vez e não tem rota "minhas"; juntamos as páginas para buscar e filtrar aqui. */
async function loadAll(me: string): Promise<Community[]> {
  const all: Community[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, meta } = await api.get<Paged<Community>>(`/communities${qs({ page, limit: 50, userId: me })}`);
    all.push(...data);
    if (page >= meta.totalPages) break;
  }
  return all;
}

export default function Communities() {
  useTitle('Comunidades');
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, () => loadAll(me));
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | 'mine'>('all');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  const mine = data.filter((c) => c.membership);
  const shown = (view === 'mine' ? mine : data).filter((c) => fold(`${c.name} ${c.description} ${c.category ?? ''}`).includes(fold(q.trim())));
  return (
    <>
      <div className="head"><h1>Comunidades</h1><Button kind="primary" onClick={() => setCreating(true)}>Criar comunidade</Button></div>
      <div className="filters">
        <Search label="Buscar comunidades" value={q} onChange={setQ} />
        <Chips label="Mostrar" value={view} onChange={setView} options={[['all', 'Todas'], ['mine', `Minhas (${mine.length})`]]} />
      </div>
      {shown.length === 0 ? (
        <Empty title={q ? 'Nada encontrado' : view === 'mine' ? 'Você não participa de nenhuma comunidade' : 'Nenhuma comunidade ainda'}>
          {!q && <p>{view === 'mine' ? 'Entre em uma ou crie a sua.' : 'Crie a primeira e convide seus amigos.'}</p>}
        </Empty>
      ) : (
        <ul className="cards">
          {shown.map((c) => (
            <li key={c._id}>
              <Link to={`/comunidades/${c._id}`}>
                {c.coverImage && <img src={c.coverImage} alt="" loading="lazy" />}
                <strong>{c.name}</strong>
                <span className="clamp">{c.description}</span>
                <small>{c.memberCount} {c.memberCount === 1 ? 'membro' : 'membros'}{c.category && `, ${c.category}`}</small>
                {c.membership ? <Tag tone="good">Você participa</Tag> : c.type !== 'open' && <Tag>Entrada com aprovação</Tag>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <CommunityForm onClose={() => setCreating(false)} onSaved={async (c) => { navigate(`/comunidades/${c._id}`); }} />}
    </>
  );
}
