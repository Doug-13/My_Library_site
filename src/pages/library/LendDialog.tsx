import { useState, type ReactNode } from 'react';
import { Alert, Button, Cover, Dialog, Field, Search, Tag } from '../../components/ui';
import { api, qs } from '../../lib/api';
import { addDays, today } from '../../lib/dates';
import { useAction, useDebounced, useLoad } from '../../lib/hooks';
import type { AvailableCopy, Page, Reader, ReaderRow } from '../../lib/types';
import { useLibrary } from './context';

/** Balcão de empréstimo: escolhe leitor, exemplar e prazo. Digitar o tombo e Enter já seleciona. */
export function LendDialog({ reader: r0, copy: c0, onClose, onDone }: { reader?: Reader; copy?: AvailableCopy; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { path, library } = useLibrary();
  const [reader, setReader] = useState<Reader | null>(r0 ?? null);
  const [copy, setCopy] = useState<AvailableCopy | null>(c0 ?? null);
  const [due, setDue] = useState(addDays(today(), library.settings.loanDays));
  const { busy, error, run, setError } = useAction();

  return (
    <Dialog title="Emprestar livro" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!reader || !copy) return;
        void run(async () => {
          await api.post(`${path}/loans`, { readerId: reader._id, copyId: copy._id, dueDate: due });
          await onDone();
          onClose();
        });
      }}>
        <h3>Leitor</h3>
        {reader ? (
          <Chosen onChange={() => { setReader(null); setError(''); }}><strong>{reader.name}</strong><small>Matrícula {reader.code}</small></Chosen>
        ) : (
          <Picker<ReaderRow>
            label="Nome ou matrícula" none="Nenhum leitor encontrado."
            load={async (q) => (await api.get<Page<ReaderRow>>(`${path}/readers${qs({ q })}`)).items.slice(0, 8)}
            exact={(r, q) => r.code === q} onPick={setReader}
            render={(r) => <span><strong>{r.name}</strong><small>Matrícula {r.code} {r.blocked && <Tag tone="bad">Bloqueado</Tag>} {r.overdueLoans > 0 && <Tag tone="bad">Com atraso</Tag>}</small></span>}
          />
        )}
        <h3>Livro</h3>
        {copy ? (
          <Chosen onChange={() => { setCopy(null); setError(''); }}><strong>{copy.title}</strong><small>Tombo {copy.code}</small></Chosen>
        ) : (
          <Picker<AvailableCopy>
            label="Tombo ou título" none="Nenhum exemplar disponível."
            load={(q) => api.get<AvailableCopy[]>(`${path}/available-copies${qs({ q })}`)}
            exact={(c, q) => c.code === q} onPick={setCopy}
            render={(c) => <><Cover src={c.image_url} title={c.title} size="s" /><span><strong>{c.title}</strong><small>Tombo {c.code}{c.location && ` · ${c.location}`}</small></span></>}
          />
        )}
        <Field label="Devolver até" type="date" required min={today()} value={due} onChange={(e) => setDue(e.target.value)} />
        <Alert>{error}</Alert>
        <footer>
          <Button onClick={onClose}>Cancelar</Button>
          <Button kind="primary" type="submit" disabled={busy || !reader || !copy}>{busy ? 'Salvando…' : 'Emprestar'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}

function Chosen({ children, onChange }: { children: ReactNode; onChange: () => void }) {
  return <div className="note"><span className="stackd">{children}</span><Button kind="quiet" onClick={onChange}>Trocar</Button></div>;
}

function Picker<T extends { _id: string }>({ label, none, load, exact, onPick, render }: {
  label: string; none: string; load: (q: string) => Promise<T[]>; exact: (item: T, q: string) => boolean; onPick: (item: T) => void; render: (item: T) => ReactNode;
}) {
  const [q, setQ] = useState('');
  const term = useDebounced(q.trim(), 250);
  const { data, error } = useLoad(term || null, () => load(term));
  const enter = useAction();
  // Leitor de código de barras digita e manda Enter antes de a lista chegar: busca na hora.
  const pickExact = () => enter.run(async () => {
    const code = q.trim();
    if (!code) return;
    const items = await load(code);
    const hit = items.find((i) => exact(i, code)) ?? (items.length === 1 ? items[0] : undefined);
    if (hit) onPick(hit);
  });
  return (
    <div className="picker">
      <Search label={label} value={q} onChange={setQ} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void pickExact(); } }} />
      <Alert>{enter.error || error}</Alert>
      {term && data && (data.length === 0 ? <p className="muted">{none}</p> : (
        <ul className="picks">{data.map((i) => <li key={i._id}><button type="button" onClick={() => onPick(i)}>{render(i)}</button></li>)}</ul>
      ))}
    </div>
  );
}
