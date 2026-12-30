import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useNotices } from '../lib/notices';
import { useProfile, useSession } from '../lib/session';
import type { Library } from '../lib/types';
import { Avatar } from './people';
import { Dialog } from './ui';

// As páginas da estante ficam sob "Meus livros", com abas próprias.
const SHELF = [['/acervo', 'Livros'], ['/emprestimos', 'Empréstimos'], ['/estatisticas', 'Estatísticas'], ['/ranking', 'Ranking']];

const ICONS = {
  home: 'M12 3 3 10.5V21h6v-6h6v6h6V10.5L12 3Z',
  books: 'M4 4h4v16H4V4Zm5 0h4v16H9V4Zm5.2 1.1 3.9-1 4 15.4-3.9 1-4-15.4Z',
  people: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.3 0-7 1.6-7 4.5V20h14v-1.5C16 15.6 12.3 14 9 14Zm7-2a3.5 3.5 0 1 0-1.2-6.8 6 6 0 0 1 0 6.6c.4.1.8.2 1.2.2Zm1.2 2.2c.9 1 1.8 2.4 1.8 4.3V20h4v-1.5c0-2.3-2.9-3.9-5.8-4.3Z',
  talk: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  more: 'M4 6h16v2.5H4V6Zm0 5h16v2.5H4V11Zm0 5h16v2.5H4V16Z',
};
const Icon = ({ name }: { name: keyof typeof ICONS }) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={ICONS[name]} fill="currentColor" /></svg>;

/** Moldura das páginas logadas. Com `library`, mostra também o menu daquela biblioteca. */
export function Shell({ children, library }: { children: ReactNode; library?: Library }) {
  const { signOut } = useSession();
  const profile = useProfile();
  const { unread } = useNotices();
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  const inShelf = pathname.startsWith('/acervo') || SHELF.some(([to]) => to === pathname);
  const base = library && `/b/${library._id}`;
  return (
    <>
      <header className="topbar">
        <Link to="/inicio" className="brand"><img src="/logo.png" alt="" width="36" height="36" />Bibliotech</Link>
        <nav aria-label="Principal">
          <NavLink to="/inicio">Início</NavLink>
          <Link to="/acervo" className={inShelf ? 'active' : ''}>Meus livros</Link>
          <NavLink to="/amigos">Amigos</NavLink>
          <NavLink to="/comunidades">Comunidades</NavLink>
          <NavLink to="/desafios">Desafios</NavLink>
          <NavLink to="/bibliotecas" className={({ isActive }) => (isActive || library ? 'active' : '')}>Bibliotecas</NavLink>
        </nav>
        <div className="who">
          <NavLink to="/mensagens" className="bell" title="Mensagens" aria-label={unread ? `Mensagens, ${unread} não lidas` : 'Mensagens'}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.8v-.7a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" fill="currentColor" /></svg>
            {unread > 0 && <b>{unread > 99 ? '99+' : unread}</b>}
          </NavLink>
          <Link to="/perfil" className="me" title="Meu perfil"><Avatar name={profile.nome_completo} photo={profile.foto_perfil} size="s" /><span>{profile.nome_completo.split(' ')[0]}</span></Link>
          <button type="button" className="leave" onClick={() => void signOut()}>Sair</button>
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
      <main className="page">
        {SHELF.some(([to]) => to === pathname) && (
          <nav className="tabs" aria-label="Meus livros">{SHELF.map(([to, text]) => <NavLink key={to} to={to}>{text}</NavLink>)}</nav>
        )}
        {children}
      </main>
      <nav className="tabbar" aria-label="Principal">
        <NavLink to="/inicio"><Icon name="home" />Início</NavLink>
        <Link to="/acervo" className={inShelf ? 'active' : ''}><Icon name="books" />Livros</Link>
        <NavLink to="/amigos"><Icon name="people" />Amigos</NavLink>
        <NavLink to="/comunidades"><Icon name="talk" />Comunidades</NavLink>
        <button type="button" aria-haspopup="dialog" onClick={() => setMore(true)}><Icon name="more" />Mais</button>
      </nav>
      {more && (
        <Dialog title="Mais" onClose={() => setMore(false)}>
          <nav className="menu" aria-label="Mais opções" onClick={() => setMore(false)}>
            <Link to="/ranking">Ranking</Link>
            <Link to="/desafios">Desafios</Link>
            <Link to="/bibliotecas">Bibliotecas</Link>
            <Link to="/emprestimos">Meus empréstimos</Link>
            <Link to="/estatisticas">Estatísticas</Link>
            <Link to="/perfil">Meu perfil</Link>
            <button type="button" onClick={() => void signOut()}>Sair</button>
          </nav>
        </Dialog>
      )}
    </>
  );
}
