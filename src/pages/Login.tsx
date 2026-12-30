import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Field } from '../components/ui';
import { useAction, useTitle } from '../lib/hooks';
import { useSession } from '../lib/session';
import { Shelf } from './Home';

export default function Login() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>(params.get('novo') ? 'up' : 'in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const session = useSession();
  const { busy, error, run, setError } = useAction();
  const title = { in: 'Entrar', up: 'Criar conta', reset: 'Recuperar senha' }[mode];
  useTitle(title);

  const go = (m: typeof mode) => { setMode(m); setError(''); setSent(false); };
  const submit = () => run(async () => {
    if (mode === 'in') await session.signIn(email, password);
    else if (mode === 'up') await session.signUp(name, email, password);
    else { await session.resetPassword(email); setSent(true); }
  });

  return (
    <main className="login">
      <div className="aside">
        <Link to="/" className="brand"><img src="/logo.png" alt="" width="44" height="44" />Bibliotech</Link>
        <p>Sua estante, seus empréstimos e suas leituras em um lugar só.</p>
        <Shelf />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <h1>{title}</h1>
        {mode === 'in' && <p className="muted">Use a mesma conta do app.</p>}
        {mode === 'up' && <Field label="Nome completo" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
        <Field label="E-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== 'reset' && (
          <Field label="Senha" type="password" required minLength={6} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        <Alert>{error}</Alert>
        {sent && <p role="status">Se houver uma conta com este e-mail, você vai receber um link para criar outra senha.</p>}
        <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Aguarde…' : mode === 'reset' ? 'Enviar link' : title}</Button>
        {mode !== 'reset' && <Button disabled={busy} onClick={() => void run(session.google)}>Continuar com o Google</Button>}
        <p className="switch">
          {mode === 'in' && <><button type="button" onClick={() => go('up')}>Criar conta</button><button type="button" onClick={() => go('reset')}>Esqueci a senha</button></>}
          {mode !== 'in' && <button type="button" onClick={() => go('in')}>Já tenho conta</button>}
        </p>
      </form>
    </main>
  );
}
