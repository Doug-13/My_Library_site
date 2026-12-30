import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useNotices } from '../lib/notices';
import { useProfile, useSession } from '../lib/session';
import type { Library } from '../lib/types';
import { Avatar } from './people';

/** Moldura das páginas logadas. Com `library`, mostra também o menu daquela biblioteca. */
export function Shell({ children, library }: { children: ReactNode; library?: Library }) {
  const { signOut } = useSession();
  const profile = useProfile();
  const { unread } = useNotices();
  const base = library && `/b/${library._id}`;
  return (
    <>
      <header className="topbar">
        <Link to="/inicio" className="brand"><img src="/logo.png" alt="" width="36" height="36" />Bibliotech</Link>
        <nav aria-label="Principal">
          <NavLink to="/inicio">Início</NavLink>
          <NavLink to="/acervo">Meus livros</NavLink>
          <NavLink to="/emprestimos">Meus empréstimos</NavLink>
          <NavLink to="/amigos">Amigos</NavLink>
          <NavLink to="/comunidades">Comunidades</NavLink>
          <NavLink to="/desafios">Desafios</NavLink>
          <NavLink to="/estatisticas">Estatísticas</NavLink>
          <NavLink to="/bibliotecas" className={({ isActive }) => (isActive || library ? 'active' : '')}>Bibliotecas</NavLink>
        </nav>
        <div className="who">
          <NavLink to="/mensagens" className="bell" title="Mensagens" aria-label={unread ? `Mensagens, ${unread} não lidas` : 'Mensagens'}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.8v-.7a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" fill="currentColor" /></svg>
            {unread > 0 && <b>{unread > 99 ? '99+' : unread}</b>}
          </NavLink>
          <Link to="/perfil" className="me" title="Meu perfil"><Avatar name={profile.nome_completo} photo={profile.foto_perfil} size="s" /><span>{profile.nome_completo.split(' ')[0]}</span></Link>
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
