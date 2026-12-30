import { useEffect, useState } from 'react';
import { Button, Chips, Empty, LoadError, Loading, Pager, Search } from '../../components/ui';
import { api, qs } from '../../lib/api';
import { useDebounced, useLoad, useTitle } from '../../lib/hooks';
import type { Loan, Page } from '../../lib/types';
import { useLibrary } from './context';
import { LendDialog } from './LendDialog';
import { LoanTable } from './LoanTable';

type View = 'active' | 'overdue' | 'returned';

export default function Loans() {
  useTitle('Empréstimos');
  const { path } = useLibrary();
  const [view, setView] = useState<View>('active');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [lending, setLending] = useState(false);
  const term = useDebounced(q.trim());
  useEffect(() => setPage(1), [term, view]);
  const query = `${path}/loans${qs({ status: view, q: term, page })}`;
  const { data, error, loading, reload } = useLoad(query, () => api.get<Page<Loan>>(query));
  return (
    <>
      <div className="head"><h1>Empréstimos</h1><Button kind="primary" onClick={() => setLending(true)}>Emprestar livro</Button></div>
      <div className="filters">
        <Search label="Buscar por tombo, livro ou leitor" value={q} onChange={setQ} />
        <Chips label="Situação" value={view} onChange={setView} options={[['active', 'Em aberto'], ['overdue', 'Atrasados'], ['returned', 'Encerrados']]} />
      </div>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : data.items.length === 0 ? (
        <Empty title={term ? 'Nada encontrado' : view === 'overdue' ? 'Nenhum atraso' : 'Nenhum empréstimo aqui'} />
      ) : (
        <>
          <LoanTable loans={data.items} onChange={reload} />
          <Pager {...data} onPage={setPage} />
        </>
      )}
      {lending && <LendDialog onClose={() => setLending(false)} onDone={reload} />}
    </>
  );
}
