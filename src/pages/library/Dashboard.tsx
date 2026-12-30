import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Empty, LoadError, Loading } from '../../components/ui';
import { api } from '../../lib/api';
import { monthName } from '../../lib/dates';
import { useLoad, useTitle } from '../../lib/hooks';
import type { Dashboard as Data } from '../../lib/types';
import { useLibrary } from './context';
import { LendDialog } from './LendDialog';
import { LoanTable } from './LoanTable';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Dashboard() {
  const { library, path, url } = useLibrary();
  useTitle(library.name);
  const { data: d, error, loading, reload } = useLoad(path, () => api.get<Data>(`${path}/dashboard`));
  const [lending, setLending] = useState(false);
  if (loading) return <Loading />;
  if (!d) return <LoadError message={error!} retry={reload} />;

  const totalCopies = d.copies.available + d.copies.loaned + d.copies.maintenance + d.copies.lost;
  const max = Math.max(1, ...d.loansPerMonth.map((m) => m.total));
  const headline = d.overdue
    ? `${plural(d.overdue, 'livro atrasado', 'livros atrasados')}`
    : d.dueToday ? `${plural(d.dueToday, 'livro vence', 'livros vencem')} hoje` : 'Nenhum livro atrasado';

  if (!totalCopies || !d.readers) {
    return (
      <Empty title="Vamos preparar sua biblioteca">
        <ol className="steps">
          <li className={totalCopies ? 'done' : ''}><Link to={`${url}/acervo`}>Cadastre os livros</Link> e quantos exemplares há de cada um.</li>
          <li className={d.readers ? 'done' : ''}><Link to={`${url}/leitores`}>Cadastre os leitores</Link>, como alunos ou moradores.</li>
          <li>Registre o primeiro empréstimo.</li>
        </ol>
      </Empty>
    );
  }
  return (
    <>
      <section className={`today ${d.overdue ? 'late' : ''}`}>
        <div>
          <h1>{headline}</h1>
          <p>{plural(d.activeLoans, 'livro está', 'livros estão')} com leitores{d.overdue > 0 && d.dueToday > 0 && `, ${plural(d.dueToday, 'vence', 'vencem')} hoje`}.</p>
        </div>
        <Button kind="primary" onClick={() => setLending(true)}>Emprestar livro</Button>
      </section>

      {d.nextDue.length > 0 && (
        <section>
          <div className="head"><h2>Próximas devoluções</h2><Link to={`${url}/emprestimos`}>Ver todos</Link></div>
          <LoanTable loans={d.nextDue} onChange={reload} />
        </section>
      )}

      <div className="two">
        <section>
          <h2>Acervo</h2>
          <dl className="facts">
            <div><dt>Títulos</dt><dd>{d.titles}</dd></div>
            <div><dt>Exemplares</dt><dd>{totalCopies}</dd></div>
            <div><dt>Disponíveis</dt><dd>{d.copies.available}</dd></div>
            <div><dt>Em manutenção</dt><dd>{d.copies.maintenance}</dd></div>
            <div><dt>Perdidos</dt><dd>{d.copies.lost}</dd></div>
            <div><dt>Leitores</dt><dd>{d.readers}</dd></div>
          </dl>
        </section>
        <section>
          <h2>Empréstimos por mês</h2>
          <ol className="months">
            {d.loansPerMonth.map((m) => (
              <li key={m.month}><b>{m.total}</b><i style={{ height: `${(m.total / max) * 100}%` }} /><span>{monthName(m.month)}</span></li>
            ))}
          </ol>
        </section>
        <section>
          <h2>Mais emprestados</h2>
          {d.topTitles.length === 0 ? <p className="muted">Aparece depois do primeiro empréstimo.</p> : (
            <ol className="top">{d.topTitles.map((t) => <li key={t.titleId}><Link to={`${url}/acervo/${t.titleId}`}>{t.title}</Link><b>{t.total}</b></li>)}</ol>
          )}
        </section>
      </div>
      {lending && <LendDialog onClose={() => setLending(false)} onDone={reload} />}
    </>
  );
}
