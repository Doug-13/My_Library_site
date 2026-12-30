import { useState } from 'react';
import { Alert, Button, Dialog, Field, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import type { Reader } from '../../lib/types';
import { useLibrary } from './context';

export function ReaderForm({ reader, onClose, onSaved }: { reader?: Reader; onClose: () => void; onSaved: (r: Reader) => Promise<unknown> | void }) {
  const { path } = useLibrary();
  const [f, setF] = useState({
    name: reader?.name ?? '', code: reader?.code ?? '', email: reader?.email ?? '',
    phone: reader?.phone ?? '', notes: reader?.notes ?? '', blocked: reader?.blocked ?? false,
  });
  const { busy, error, run } = useAction();
  return (
    <Dialog title={reader ? 'Editar leitor' : 'Cadastrar leitor'} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        void run(async () => onSaved(await (reader ? api.patch<Reader>(`${path}/readers/${reader._id}`, f) : api.post<Reader>(`${path}/readers`, f))));
      }}>
        <Field label="Nome" required maxLength={120} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Matrícula" maxLength={40} hint={reader ? undefined : 'Deixe vazio para gerar o próximo número.'} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
        <div className="cols">
          <Field label="Telefone" type="tel" maxLength={40} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <Field label="E-mail" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
        <TextArea label="Observações" maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        <label className="check"><input type="checkbox" checked={f.blocked} onChange={(e) => setF({ ...f, blocked: e.target.checked })} />Bloquear novos empréstimos</label>
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button></footer>
      </form>
    </Dialog>
  );
}
