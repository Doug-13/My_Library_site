import { Outlet, useParams } from 'react-router-dom';
import { Shell } from '../../components/Shell';
import { Empty, LoadError, Loading } from '../../components/ui';
import { api } from '../../lib/api';
import { useLoad } from '../../lib/hooks';
import type { Library } from '../../lib/types';
import { LibraryCtx } from './context';

export default function LibraryLayout() {
  const { libraryId } = useParams();
  const { data, error, loading, reload } = useLoad('mine', () => api.get<Library[]>('/libraries/mine'));
  const library = data?.find((l) => l._id === libraryId);
  if (loading) return <Shell><Loading /></Shell>;
  if (!data) return <Shell><LoadError message={error!} retry={reload} /></Shell>;
  if (!library) return <Shell><Empty title="Biblioteca não encontrada"><p>Ela não existe ou você não faz parte da equipe.</p></Empty></Shell>;
  return (
    <LibraryCtx.Provider value={{ library, reload }}>
      {/* key: trocar de biblioteca recomeça as páginas do zero */}
      <Shell library={library} key={library._id}><Outlet /></Shell>
    </LibraryCtx.Provider>
  );
}
