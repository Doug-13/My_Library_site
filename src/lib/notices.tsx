import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { api } from './api';
import { useLoad } from './hooks';
import { useProfile } from './session';
import type { Notice } from './types';

const EVERY = 120_000;

function useNoticesValue() {
  const { _id: me } = useProfile();
  const load = useLoad(me, () => api.get<Notice[]>(`/notifications/${me}/all-friends-notifications`));
  const { reload } = load;
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) void reload(); }, EVERY);
    return () => clearInterval(id);
  }, [reload]);
  return { ...load, unread: (load.data ?? []).filter(isUnread).length };
}

/** Avisos para "todos os amigos" são um registro só, dividido por todos: não têm lido/não lido por pessoa. */
export const isUnread = (n: Notice) => n.recipient_id !== 'allFriends' && n.status !== 'read' && !n.read_at;

const Ctx = createContext<ReturnType<typeof useNoticesValue> | null>(null);
export function NoticesProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useNoticesValue()}>{children}</Ctx.Provider>;
}
export const useNotices = () => useContext(Ctx)!;
