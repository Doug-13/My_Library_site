import '@fontsource-variable/archivo/wdth.css';
import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Shell } from './components/Shell';
import { Button, Empty, LoadError, Loading } from './components/ui';
import { NoticesProvider } from './lib/notices';
import { SessionProvider, useSession } from './lib/session';
import Home from './pages/Home';
import Login from './pages/Login';
import './styles.css';

const Start = lazy(() => import('./pages/Start'));
const Stats = lazy(() => import('./pages/Stats'));
const Ranking = lazy(() => import('./pages/Ranking'));
const MyProfile = lazy(() => import('./pages/MyProfile'));
const BookPage = lazy(() => import('./pages/BookPage'));
const MyBooks = lazy(() => import('./pages/MyBooks'));
const MyLoans = lazy(() => import('./pages/MyLoans'));
const Friends = lazy(() => import('./pages/Friends'));
const PersonPage = lazy(() => import('./pages/PersonPage'));
const Notices = lazy(() => import('./pages/Notices'));
const Communities = lazy(() => import('./pages/community/Communities'));
const CommunityPage = lazy(() => import('./pages/community/CommunityPage'));
const Challenges = lazy(() => import('./pages/challenge/Challenges'));
const ChallengePage = lazy(() => import('./pages/challenge/ChallengePage'));
const Libraries = lazy(() => import('./pages/Libraries'));
const LibraryLayout = lazy(() => import('./pages/library/Layout'));
const Dashboard = lazy(() => import('./pages/library/Dashboard'));
const Loans = lazy(() => import('./pages/library/Loans'));
const Catalog = lazy(() => import('./pages/library/Catalog'));
const TitlePage = lazy(() => import('./pages/library/TitlePage'));
const Readers = lazy(() => import('./pages/library/Readers'));
const ReaderPage = lazy(() => import('./pages/library/ReaderPage'));
const Settings = lazy(() => import('./pages/library/Settings'));

/** No plano grátis o servidor dorme; a primeira visita pode levar quase um minuto. */
function Starting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(id);
  }, []);
  return (
    <main className="starting">
      <img src="/logo.png" alt="Bibliotech" width="96" height="96" />
      <Loading />
      {slow && <p className="muted">O servidor está acordando. Isso pode levar até um minuto.</p>}
    </main>
  );
}

/** Páginas para quem ainda não entrou. Quem já entrou volta para onde estava indo. */
function Guest() {
  const { state } = useSession();
  const location = useLocation();
  if (state.status === 'in') return <Navigate to={location.state?.from ?? '/inicio'} replace />;
  // 'loading' e 'error' só trocam a tela depois do login, para não piscar a página inicial.
  return state.status === 'error' ? <Failed /> : <Outlet />;
}

function Member() {
  const { state } = useSession();
  const location = useLocation();
  if (state.status === 'loading') return <Starting />;
  if (state.status === 'error') return <Failed />;
  if (state.status === 'out') return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />;
  return <NoticesProvider><Suspense fallback={<Loading />}><Outlet /></Suspense></NoticesProvider>;
}

function Failed() {
  const { state, retry, signOut } = useSession();
  return (
    <main className="starting">
      <LoadError message={state.status === 'error' ? state.message : ''} retry={() => void retry()} />
      <Button kind="quiet" onClick={() => void signOut()}>Sair</Button>
    </main>
  );
}

const Framed = () => <Shell><Suspense fallback={<Loading />}><Outlet /></Suspense></Shell>;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Guest />}>
            <Route index element={<Home />} />
            <Route path="entrar" element={<Login />} />
          </Route>
          <Route element={<Member />}>
            <Route element={<Framed />}>
              <Route path="inicio" element={<Start />} />
              <Route path="acervo" element={<MyBooks />} />
              <Route path="acervo/:bookId" element={<BookPage />} />
              <Route path="estatisticas" element={<Stats />} />
              <Route path="ranking" element={<Ranking />} />
              <Route path="perfil" element={<MyProfile />} />
              <Route path="emprestimos" element={<MyLoans />} />
              <Route path="amigos" element={<Friends />} />
              <Route path="pessoas/:personId" element={<PersonPage />} />
              <Route path="comunidades" element={<Communities />} />
              <Route path="comunidades/:communityId" element={<CommunityPage />} />
              <Route path="desafios" element={<Challenges />} />
              <Route path="desafios/:challengeId" element={<ChallengePage />} />
              <Route path="mensagens" element={<Notices />} />
              <Route path="bibliotecas" element={<Libraries />} />
            </Route>
            <Route path="b/:libraryId" element={<LibraryLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="emprestimos" element={<Loans />} />
              <Route path="acervo" element={<Catalog />} />
              <Route path="acervo/:titleId" element={<TitlePage />} />
              <Route path="leitores" element={<Readers />} />
              <Route path="leitores/:readerId" element={<ReaderPage />} />
              <Route path="configuracoes" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<main className="starting"><Empty title="Página não encontrada"><a href="/">Ir para o início</a></Empty></main>} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
);
