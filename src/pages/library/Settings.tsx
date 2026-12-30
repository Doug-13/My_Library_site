import { useState } from 'react';
import { Alert, Button, Confirm, Field, LoadError, Loading, Select, Tag } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction, useLoad, useTitle } from '../../lib/hooks';
import type { Member, Role } from '../../lib/types';
import { useLibrary } from './context';

export default function Settings() {
  useTitle('Configurações');
  const { library } = useLibrary();
  const admin = library.role === 'admin';
  return (
    <>
      <h1>Configurações</h1>
      {!admin && <p className="muted">Só administradores podem alterar esta página.</p>}
      <div className="settings"><Info admin={admin} /><Team admin={admin} /></div>
    </>
  );
}

function Info({ admin }: { admin: boolean }) {
  const { library, path, reload } = useLibrary();
  const s = library.settings;
  const [f, setF] = useState({ name: library.name, city: library.city, state: library.state, address: library.address, phone: library.phone, email: library.email });
  const [rules, setRules] = useState({ loanDays: String(s.loanDays), maxLoansPerReader: String(s.maxLoansPerReader), maxRenewals: String(s.maxRenewals), blockOverdue: s.blockOverdue });
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const input = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => { setSaved(false); setF({ ...f, [k]: e.target.value }); } });
  const rule = (k: 'loanDays' | 'maxLoansPerReader' | 'maxRenewals') => ({ type: 'number', required: true, value: rules[k], onChange: (e: { target: { value: string } }) => { setSaved(false); setRules({ ...rules, [k]: e.target.value }); } });
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      void run(async () => {
        await api.patch(path, { ...f, settings: { loanDays: Number(rules.loanDays), maxLoansPerReader: Number(rules.maxLoansPerReader), maxRenewals: Number(rules.maxRenewals), blockOverdue: rules.blockOverdue } });
        await reload();
        setSaved(true);
      });
    }}>
      <fieldset disabled={!admin}>
        <h2>Regras de empréstimo</h2>
        <div className="cols">
          <Field label="Prazo em dias" min={1} max={365} {...rule('loanDays')} />
          <Field label="Livros por leitor" min={1} max={100} {...rule('maxLoansPerReader')} />
          <Field label="Renovações permitidas" min={0} max={50} {...rule('maxRenewals')} />
        </div>
        <label className="check"><input type="checkbox" checked={rules.blockOverdue} onChange={(e) => { setSaved(false); setRules({ ...rules, blockOverdue: e.target.checked }); }} />Quem está com atraso não pega outro livro</label>
        <h2>Dados da biblioteca</h2>
        <Field label="Nome" required maxLength={120} {...input('name')} />
        <Field label="Endereço" maxLength={200} {...input('address')} />
        <div className="cols">
          <Field label="Cidade" maxLength={80} {...input('city')} />
          <Field label="Estado" maxLength={40} {...input('state')} />
          <Field label="Telefone" type="tel" maxLength={40} {...input('phone')} />
          <Field label="E-mail" type="email" {...input('email')} />
        </div>
        <Alert>{error}</Alert>
        {admin && <p className="actions"><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</Button>{saved && <span role="status">Alterações salvas.</span>}</p>}
      </fieldset>
    </form>
  );
}

function Team({ admin }: { admin: boolean }) {
  const { path } = useLibrary();
  const { data, error, loading, reload } = useLoad(`${path}/members`, () => api.get<Member[]>(`${path}/members`));
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('librarian');
  const [removing, setRemoving] = useState<Member | null>(null);
  const add = useAction();
  return (
    <section>
      <h2>Equipe</h2>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : (
        <ul className="team">
          {data.map((m) => (
            <li key={m.memberId}>
              <span className="stackd"><strong>{m.name}</strong><small>{m.email}</small></span>
              <Tag>{m.role === 'admin' ? 'Administra' : 'Atendimento'}</Tag>
              {admin && !m.isCreator && <Button kind="quiet" aria-label={`Remover ${m.name}`} onClick={() => setRemoving(m)}>Remover</Button>}
            </li>
          ))}
        </ul>
      )}
      {admin && (
        <form onSubmit={(e) => { e.preventDefault(); void add.run(async () => { await api.post(`${path}/members`, { email: email.trim(), role }); setEmail(''); await reload(); }); }}>
          <h3>Incluir pessoa</h3>
          <Field label="E-mail da conta no Bibliotech" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select label="Função" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="librarian">Atendimento: acervo, leitores e empréstimos</option>
            <option value="admin">Administração: tudo, inclusive equipe e regras</option>
          </Select>
          <Alert>{add.error}</Alert>
          <Button type="submit" disabled={add.busy}>{add.busy ? 'Incluindo…' : 'Incluir na equipe'}</Button>
        </form>
      )}
      {removing && (
        <Confirm title="Remover da equipe" action="Remover" onClose={() => setRemoving(null)} onConfirm={async () => { await api.del(`${path}/members/${removing.memberId}`); await reload(); }}>
          <b>{removing.name}</b> perde o acesso a esta biblioteca.
        </Confirm>
      )}
    </section>
  );
}
