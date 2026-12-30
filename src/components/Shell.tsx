import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useProfile, useSession } from '../lib/session';
import type { Library } from '../lib/types';

/** Moldura das páginas logadas. Com `library`, mostra também o menu daquela biblioteca. */
export function Shell({ children, library }: { children: ReactNode; library?: Library }) {
  const { signOut } = useSession();
  const profile = useProfile();
  const base = library && `/b/${library._id}`;
  return (
    <>
      <header className="topbar">
        <Link to="/acervo" className="brand"><img src="/logo.png" alt="" width="36" height="36" />Bibliotech</Link>
        <nav aria-label="Principal">
          <NavLink to="/acervo">Meus livros</NavLink>
          <NavLink to="/emprestimos">Meus empréstimos</NavLink>
          <NavLink to="/bibliotecas" className={({ isActive }) => (isActive || library ? 'active' : '')}>Bibliotecas</NavLink>
        </nav>
        <div className="who">
          <span title={profile.email}>{profile.nome_completo.split(' ')[0]}</span>
          <button type="button" onClick={() => void signOut()}>Sair</button>
        </div>
      </header>
      {library && (
        <div className="libbar">
          <strong>{library.name}</strong>
          <nav aria-label={library.name}>
            <NavLink end to={base!}>Painel</NavLink>
            <NavLink to={`${base}/emprestimos`}>Empréstimos</NavLink>
            <NavLink to={`${base}/acervo`}>Acervo</NavLink>
            <NavLink to={`${base}/leitores`}>Leitores</NavLink>
            <NavLink to={`${base}/configuracoes`}>Configurações</NavLink>
          </nav>
        </div>
      )}
      <main className="page">{children}</main>
    </>
  );
}
