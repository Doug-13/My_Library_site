import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Chips, Cover, Empty, LoadError, Loading, Pager, Search, Tag } from '../../components/ui';
import { api, qs } from '../../lib/api';
import { useDebounced, useLoad, useTitle } from '../../lib/hooks';
import type { Page, TitleRow } from '../../lib/types';
import { useLibrary } from './context';
import { TitleForm } from './TitleForm';

export default function Catalog() {
  useTitle('Acervo');
  const { path, url } = useLibrary();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | 'available'>('all');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const term = useDebounced(q.trim());
  useEffect(() => setPage(1), [term, view]);
  const query = `${path}/titles${qs({ q: term, available: view === 'available', page })}`;
  const { data, error, loading, reload } = useLoad(query, () => api.get<Page<TitleRow>>(query));
  return (
    <>
      <div className="head"><h1>Acervo</h1><Button kind="primary" onClick={() => setAdding(true)}>Cadastrar livro</Button></div>
      <div className="filters">
        <Search label="Buscar por título, autor, ISBN ou tombo" value={q} onChange={setQ} />
        <Chips label="Disponibilidade" value={view} onChange={setView} options={[['all', 'Todos'], ['available', 'Disponíveis']]} />
      </div>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : data.items.length === 0 ? (
        <Empty title={term || view === 'available' ? 'Nada encontrado' : 'O acervo está vazio'}>{!term && view === 'all' && <p>Cadastre o primeiro livro pelo ISBN ou pelo título.</p>}</Empty>
      ) : (
        <>
          <ul className="rows">
            {data.items.map((t) => (
              <li key={t._id}>
                <Link to={`${url}/acervo/${t._id}`}>
                  <Cover src={t.image_url} title={t.title} size="s" />
                  <span className="stackd"><strong>{t.title}</strong><small>{[t.author, t.category].filter(Boolean).join(' · ')}</small></span>
                  <Tag tone={t.available ? 'good' : 'neutral'}>{t.available} de {t.copies} na estante</Tag>
                </Link>
              </li>
            ))}
          </ul>
          <Pager {...data} onPage={setPage} />
        </>
      )}
      {adding && <TitleForm onClose={() => setAdding(false)} onSaved={(t) => navigate(`${url}/acervo/${t._id}`)} />}
    </>
  );
}
