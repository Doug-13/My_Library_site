import { useState } from 'react';
import { Alert, Button, Chips, Empty, LoadError, Loading, Tag } from '../components/ui';
import { api } from '../lib/api';
import { dueText, formatDay, today } from '../lib/dates';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile } from '../lib/session';
import type { PersonalBook } from '../lib/types';

export default function MyLoans() {
  useTitle('Meus empréstimos');
  const { _id: me } = useProfile();
  const { data: books, error, loading, reload } = useLoad(me, () => api.get<PersonalBook[]>(`/books/${me}/with-loans`));
  const [view, setView] = useState<'Pendente' | 'Devolvido'>('Pendente');
  const action = useAction();

  if (loading) return <Loading />;
  if (!books) return <LoadError message={error!} retry={reload} />;
  const rows = books
    .flatMap((b) => b.loans.map((loan) => ({ loan, title: b.title })))
    .filter((r) => r.loan.status === view)
    .sort((a, b) => a.loan.returnDate.localeCompare(b.loan.returnDate) * (view === 'Pendente' ? 1 : -1));
  return (
    <>
      <div className="head"><h1>Meus empréstimos</h1></div>
      <Chips label="Situação" value={view} onChange={setView} options={[['Pendente', 'Em aberto'], ['Devolvido', 'Devolvidos']]} />
      <Alert>{action.error}</Alert>
      {rows.length === 0 ? (
        <Empty title={view === 'Pendente' ? 'Nenhum livro emprestado' : 'Nada devolvido ainda'}>
          <p>Para emprestar, abra um livro em Meus livros e escolha Emprestar.</p>
        </Empty>
      ) : (
        <table>
          <thead><tr><th>Livro</th><th>Com</th><th>Emprestado em</th><th>Devolver até</th><th /></tr></thead>
          <tbody>
            {rows.map(({ loan, title }) => (
              <tr key={loan._id}>
                <td data-l="Livro"><strong>{title}</strong></td>
                <td data-l="Com">{loan.borrowerName}</td>
                <td data-l="Emprestado em">{formatDay(loan.loanDate)}</td>
                <td data-l="Devolver até">{formatDay(loan.returnDate)} {view === 'Pendente' && <Tag tone={loan.returnDate.slice(0, 10) < today() ? 'bad' : 'neutral'}>{dueText(loan.returnDate)}</Tag>}</td>
                <td className="act">{view === 'Pendente' && <Button disabled={action.busy} onClick={() => action.run(async () => { await api.patch(`/loans/${loan._id}`, { status: 'Devolvido' }); await reload(); })}>Devolvido</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
