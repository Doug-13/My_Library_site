import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Dialog, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import { dueText, formatDay, today } from '../../lib/dates';
import { useAction } from '../../lib/hooks';
import type { Loan } from '../../lib/types';
import { useLibrary } from './context';

/** Lista de empréstimos com devolver/renovar. `hide` tira a coluna que a página já mostra. */
export function LoanTable({ loans, onChange, hide }: { loans: Loan[]; onChange: () => Promise<unknown>; hide?: 'book' | 'reader' }) {
  const { path, url } = useLibrary();
  const { busy, error, run } = useAction();
  const [returning, setReturning] = useState<Loan | null>(null);
  return (
    <>
      <Alert>{error}</Alert>
      <table>
        <thead>
          <tr>{hide !== 'book' && <th>Livro</th>}<th>Tombo</th>{hide !== 'reader' && <th>Leitor</th>}<th>Emprestado em</th><th>Devolução</th><th /></tr>
        </thead>
        <tbody>
          {loans.map((l) => (
            <tr key={l._id}>
              {hide !== 'book' && <td data-l="Livro"><Link to={`${url}/acervo/${l.titleId}`}>{l.bookTitle}</Link></td>}
              <td data-l="Tombo" className="num">{l.copyCode}</td>
              {hide !== 'reader' && <td data-l="Leitor"><Link to={`${url}/leitores/${l.readerId}`}>{l.readerName}</Link></td>}
              <td data-l="Emprestado em">{formatDay(l.loanDate)}</td>
              <td data-l="Devolução">
                {l.status === 'returned'
                  ? <>Encerrado em {formatDay(l.returnedDate)}</>
                  : <>{formatDay(l.dueDate)} <Tag tone={l.dueDate < today() ? 'bad' : l.dueDate === today() ? 'warn' : 'neutral'}>{dueText(l.dueDate)}</Tag></>}
              </td>
              <td className="act">
                {l.status === 'active' && (
                  <>
                    <Button kind="quiet" disabled={busy} onClick={() => run(async () => { await api.post(`${path}/loans/${l._id}/renew`); await onChange(); })}>Renovar</Button>
                    <Button disabled={busy} onClick={() => setReturning(l)}>Devolver</Button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {returning && <ReturnDialog loan={returning} onClose={() => setReturning(null)} onDone={onChange} />}
    </>
  );
}

function ReturnDialog({ loan, onClose, onDone }: { loan: Loan; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { path } = useLibrary();
  const { busy, error, run } = useAction();
  const finish = (lost: boolean) => run(async () => {
    await api.post(`${path}/loans/${loan._id}/return`, { lost });
    await onDone();
    onClose();
  });
  return (
    <Dialog title="Devolver livro" onClose={onClose}>
      <p><b>{loan.bookTitle}</b> (tombo {loan.copyCode}), com <b>{loan.readerName}</b>.</p>
      <Alert>{error}</Alert>
      <footer>
        <Button kind="quiet" disabled={busy} onClick={() => finish(true)}>Foi perdido</Button>
        <Button kind="primary" autoFocus disabled={busy} onClick={() => finish(false)}>{busy ? 'Salvando…' : 'Confirmar devolução'}</Button>
      </footer>
    </Dialog>
  );
}
