import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Dialog, Empty, Field, LoadError, Loading } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import type { Library } from '../lib/types';

export default function Libraries() {
  useTitle('Bibliotecas');
  const { data, error, loading, reload } = useLoad('mine', () => api.get<Library[]>('/libraries/mine'));
  const [creating, setCreating] = useState(false);
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;
  return (
    <>
      <div className="head">
        <h1>Bibliotecas</h1>
        {data.length > 0 && <Button kind="primary" onClick={() => setCreating(true)}>Nova biblioteca</Button>}
      </div>
      {data.length === 0 ? (
        <Empty title="Você ainda não faz parte de nenhuma biblioteca">
          <p>Crie a biblioteca da sua escola, bairro ou instituição para controlar acervo, leitores e empréstimos. Se ela já existe, peça para o administrador incluir seu e-mail na equipe.</p>
          <Button kind="primary" onClick={() => setCreating(true)}>Criar biblioteca</Button>
        </Empty>
      ) : (
        <ul className="libs">
          {data.map((l) => (
            <li key={l._id}>
              <Link to={`/b/${l._id}`}>
                <strong>{l.name}</strong>
                <span>{[l.city, l.state].filter(Boolean).join(', ')}</span>
                <small>{l.role === 'admin' ? 'Você administra' : 'Você faz parte da equipe'}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ name: '', city: '', state: '' });
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  return (
    <Dialog title="Nova biblioteca" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => navigate(`/b/${(await api.post<Library>('/libraries', f))._id}`)); }}>
        <Field label="Nome da biblioteca" required maxLength={120} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="cols">
          <Field label="Cidade" maxLength={80} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
          <Field label="Estado" maxLength={40} value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} />
        </div>
        <Alert>{error}</Alert>
        <footer>
          <Button onClick={onClose}>Cancelar</Button>
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Criando…' : 'Criar biblioteca'}</Button>
        </footer>
      </form>
    </Dialog>
  );
}
