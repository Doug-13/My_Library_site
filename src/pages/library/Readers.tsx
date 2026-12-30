import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Empty, LoadError, Loading, Pager, Search, Tag } from '../../components/ui';
import { api, qs } from '../../lib/api';
import { useDebounced, useLoad, useTitle } from '../../lib/hooks';
import type { Page, ReaderRow } from '../../lib/types';
import { useLibrary } from './context';
import { ReaderForm } from './ReaderForm';

export default function Readers() {
  useTitle('Leitores');
  const { path, url } = useLibrary();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const term = useDebounced(q.trim());
  useEffect(() => setPage(1), [term]);
  const query = `${path}/readers${qs({ q: term, page })}`;
  const { data, error, loading, reload } = useLoad(query, () => api.get<Page<ReaderRow>>(query));
  return (
    <>
      <div className="head"><h1>Leitores</h1><Button kind="primary" onClick={() => setAdding(true)}>Cadastrar leitor</Button></div>
      <div className="filters"><Search label="Buscar por nome, matrícula, telefone ou e-mail" value={q} onChange={setQ} /></div>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : data.items.length === 0 ? (
        <Empty title={term ? 'Nada encontrado' : 'Nenhum leitor cadastrado'} />
      ) : (
        <>
          <table>
            <thead><tr><th>Nome</th><th>Matrícula</th><th>Telefone</th><th>Livros com o leitor</th></tr></thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r._id}>
                  <td data-l="Nome"><Link to={`${url}/leitores/${r._id}`}>{r.name}</Link> {r.blocked && <Tag tone="bad">Bloqueado</Tag>}</td>
                  <td data-l="Matrícula" className="num">{r.code}</td>
                  <td data-l="Telefone">{r.phone}</td>
                  <td data-l="Livros">{r.activeLoans} {r.overdueLoans > 0 && <Tag tone="bad">{r.overdueLoans} em atraso</Tag>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager {...data} onPage={setPage} />
        </>
      )}
      {adding && <ReaderForm onClose={() => setAdding(false)} onSaved={(r) => navigate(`${url}/leitores/${r._id}`)} />}
    </>
  );
}
