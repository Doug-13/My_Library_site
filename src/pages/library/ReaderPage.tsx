import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Confirm, LoadError, Loading, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import { useLoad, useTitle } from '../../lib/hooks';
import type { ReaderDetail } from '../../lib/types';
import { useLibrary } from './context';
import { LendDialog } from './LendDialog';
import { LoanTable } from './LoanTable';
import { ReaderForm } from './ReaderForm';

export default function ReaderPage() {
  const { path, url } = useLibrary();
  const { readerId } = useParams();
  const navigate = useNavigate();
  const mine = `${path}/readers/${readerId}`;
  const { data: r, error, loading, reload } = useLoad(mine, () => api.get<ReaderDetail>(mine));
  const [open, setOpen] = useState<'edit' | 'delete' | 'lend' | null>(null);
  useTitle(r?.name ?? 'Leitor');
  if (loading) return <Loading />;
  if (!r) return <LoadError message={error!} retry={reload} />;
  const active = r.loans.filter((l) => l.status === 'active');
  const past = r.loans.filter((l) => l.status === 'returned');
  return (
    <>
      <p className="back"><Link to={`${url}/leitores`}>Leitores</Link></p>
      <div className="head">
        <h1>{r.name} {r.blocked && <Tag tone="bad">Bloqueado</Tag>}</h1>
        <span className="actions">
          <Button kind="quiet" onClick={() => setOpen('delete')}>Excluir</Button>
          <Button onClick={() => setOpen('edit')}>Editar</Button>
          <Button kind="primary" disabled={r.blocked} onClick={() => setOpen('lend')}>Emprestar livro</Button>
        </span>
      </div>
      <p>{[`Matrícula ${r.code}`, r.phone, r.email].filter(Boolean).join(' · ')}</p>
      {r.notes && <p className="muted">{r.notes}</p>}
      <section><h2>Com o leitor agora</h2>{active.length ? <LoanTable hide="reader" loans={active} onChange={reload} /> : <p className="muted">Nenhum livro no momento.</p>}</section>
      {past.length > 0 && <section><h2>Histórico</h2><LoanTable hide="reader" loans={past} onChange={reload} /></section>}
      {open === 'edit' && <ReaderForm reader={r} onClose={() => setOpen(null)} onSaved={async () => { await reload(); setOpen(null); }} />}
      {open === 'lend' && <LendDialog reader={r} onClose={() => setOpen(null)} onDone={reload} />}
      {open === 'delete' && (
        <Confirm title="Excluir leitor" action="Excluir" onClose={() => setOpen(null)} onConfirm={async () => { await api.del(mine); navigate(`${url}/leitores`); }}>
          Os dados de <b>{r.name}</b> são apagados. O histórico de empréstimos fica sem o nome.
        </Confirm>
      )}
    </>
  );
}
