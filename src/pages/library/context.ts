import { createContext, useContext } from 'react';
import type { Library } from '../../lib/types';

export const LibraryCtx = createContext<{ library: Library; reload: () => Promise<void> } | null>(null);

/** Biblioteca aberta, com `api` (caminho na API) e `url` (caminho no site) já prontos. */
export function useLibrary() {
  const { library, reload } = useContext(LibraryCtx)!;
  return { library, reload, path: `/libraries/${library._id}`, url: `/b/${library._id}` };
}
