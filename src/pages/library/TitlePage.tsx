import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Confirm, Cover, Dialog, Field, LoadError, Loading, Select, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction, useLoad, useTitle } from '../../lib/hooks';
import type { AvailableCopy, Copy, CopyStatus, TitleDetail } from '../../lib/types';
import { useLibrary } from './context';
import { LendDialog } from './LendDialog';
import { LoanTable } from './LoanTable';
import { TitleForm } from './TitleForm';

const STATUS: Record<CopyStatus, [string, 'good' | 'warn' | 'neutral' | 'bad']> = {
  available: ['Na estante', 'good'],
  loaned: ['Emprestado', 'warn'],
  maintenance: ['Em manutenção', 'neutral'],
  lost: ['Perdido', 'bad'],
};
type Open = { kind: 'edit' | 'delete' | 'add' } | { kind: 'copy' | 'lend' | 'deleteCopy'; copy: Copy };

export default function TitlePage() {
  const { path, url } = useLibrary();
  const { titleId } = useParams();
  const navigate = useNavigate();
  const api_ = `${path}/titles/${titleId}`;
  const { data: t, error, loading, reload } = useLoad(api_, () => api.get<TitleDetail>(api_));
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  useTitle(t?.title ?? 'Livro');
  if (loading) return <Loading />;
  if (!t) return <LoadError message={error!} retry={reload} />;
  const active = t.loans.filter((l) => l.status === 'active');
  const past = t.loans.filter((l) => l.status === 'returned');
  return (
    <>
      <p className="back"><Link to={`${url}/acervo`}>Acervo</Link></p>
      <section className="bookhead">
        <Cover src={t.image_url} title={t.title} size="l" />
        <div>
          <h1>{t.title}</h1>
          <p>{[t.author, t.publisher, t.publishedDate?.slice(0, 4)].filter(Boolean).join(' · ')}</p>
          {(t.isbn || t.category) && <p className="muted">{[t.isbn && `ISBN ${t.isbn}`, t.category].filter(Boolean).join(' · ')}</p>}
          {t.description && <p className="desc">{t.description}</p>}
          <p className="actions"><Button onClick={() => setOpen({ kind: 'edit' })}>Editar</Button><Button kind="quiet" onClick={() => setOpen({ kind: 'delete' })}>Excluir</Button></p>
        </div>
      </section>
      <section>
        <div className="head"><h2>Exemplares</h2><Button onClick={() => setOpen({ kind: 'add' })}>Incluir exemplares</Button></div>
        {t.copies.length === 0 ? <p className="muted">Nenhum exemplar cadastrado.</p> : (
          <table>
            <thead><tr><th>Tombo</th><th>Localização</th><th>Situação</th><th /></tr></thead>
            <tbody>
              {t.copies.map((c) => (
                <tr key={c._id}>
                  <td data-l="Tombo" className="num">{c.code}</td>
                  <td data-l="Localização">{c.location}</td>
                  <td data-l="Situação"><Tag tone={STATUS[c.status][1]}>{STATUS[c.status][0]}</Tag></td>
                  <td className="act">
                    <Button kind="quiet" onClick={() => setOpen({ kind: 'copy', copy: c })}>Editar</Button>
                    {c.status === 'available' && <Button onClick={() => setOpen({ kind: 'lend', copy: c })}>Emprestar</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {active.length > 0 && <section><h2>Com leitores agora</h2><LoanTable hide="book" loans={active} onChange={reload} /></section>}
      {past.length > 0 && <section><h2>Histórico</h2><LoanTable hide="book" loans={past} onChange={reload} /></section>}

      {open?.kind === 'edit' && <TitleForm title={t} onClose={close} onSaved={async () => { await reload(); close(); }} />}
      {open?.kind === 'add' && <AddCopies api={api_} onClose={close} onSaved={reload} />}
      {open?.kind === 'copy' && <EditCopy copy={open.copy} onClose={close} onSaved={reload} onDelete={() => setOpen({ kind: 'deleteCopy', copy: open.copy })} />}
      {open?.kind === 'lend' && <LendDialog copy={{ ...open.copy, title: t.title, author: t.author, image_url: t.image_url } as AvailableCopy} onClose={close} onDone={reload} />}
      {open?.kind === 'delete' && (
        <Confirm title="Excluir livro" action="Excluir" onClose={close} onConfirm={async () => { await api.del(api_); navigate(`${url}/acervo`); }}>
          <b>{t.title}</b> e seus {t.copies.length} exemplar(es) saem do acervo. O histórico de empréstimos é mantido.
        </Confirm>
      )}
      {open?.kind === 'deleteCopy' && (
        <Confirm title="Excluir exemplar" action="Excluir" onClose={close} onConfirm={async () => { await api.del(`${path}/copies/${open.copy._id}`); await reload(); }}>
          O exemplar de tombo <b>{open.copy.code}</b> sai do acervo.
        </Confirm>
      )}
    </>
  );
}

function AddCopies({ api: base, onClose, onSaved }: { api: string; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [quantity, setQuantity] = useState('1');
  const [code, setCode] = useState('');
  const [location, setLocation] = useState('');
  const { busy, error, run } = useAction();
  return (
    <Dialog title="Incluir exemplares" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.post(`${base}/copies`, { quantity: Number(quantity), code: quantity === '1' ? code : '', location }); await onSaved(); onClose(); }); }}>
        <Field label="Quantidade" type="number" required min={1} max={100} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        {quantity === '1' && <Field label="Tombo" maxLength={40} value={code} onChange={(e) => setCode(e.target.value)} hint="Deixe vazio para gerar o próximo número." />}
        <Field label="Localização" maxLength={80} value={location} onChange={(e) => setLocation(e.target.value)} />
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>Incluir</Button></footer>
      </form>
    </Dialog>
  );
}

function EditCopy({ copy, onClose, onSaved, onDelete }: { copy: Copy; onClose: () => void; onSaved: () => Promise<unknown>; onDelete: () => void }) {
  const { path } = useLibrary();
  const [code, setCode] = useState(copy.code);
  const [location, setLocation] = useState(copy.location);
  const [status, setStatus] = useState(copy.status);
  const { busy, error, run } = useAction();
  const loaned = copy.status === 'loaned';
  return (
    <Dialog title="Editar exemplar" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.patch(`${path}/copies/${copy._id}`, { code, location, ...(loaned ? {} : { status }) }); await onSaved(); onClose(); }); }}>
        <Field label="Tombo" required maxLength={40} value={code} onChange={(e) => setCode(e.target.value)} />
        <Field label="Localização" maxLength={80} value={location} onChange={(e) => setLocation(e.target.value)} />
        <Select label="Situação" value={status} disabled={loaned} onChange={(e) => setStatus(e.target.value as CopyStatus)}>
          {(Object.keys(STATUS) as CopyStatus[]).filter((s) => loaned || s !== 'loaned').map((s) => <option key={s} value={s}>{STATUS[s][0]}</option>)}
        </Select>
        <Alert>{error}</Alert>
        <footer>
          {!loaned && <Button kind="quiet" onClick={onDelete}>Excluir</Button>}
          <Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>Salvar</Button>
        </footer>
      </form>
    </Dialog>
  );
}
