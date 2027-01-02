import { useCallback, useEffect, useRef, useState } from 'react';

/** Carrega dados e recarrega quando `key` muda. Respostas atrasadas são descartadas. */
export function useLoad<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null });
  const loadRef = useRef(load);
  loadRef.current = load;
  const turn = useRef(0);

  const reload = useCallback(async () => {
    if (key === null) return;
    const mine = ++turn.current;
    try {
      const data = await loadRef.current();
      if (mine === turn.current) setState({ key, data });
    } catch (e) {
      if (mine === turn.current) setState((s) => ({ key, data: s.key === key ? s.data : undefined, error: (e as Error).message }));
    }
  }, [key]);

  useEffect(() => {
    void reload();
    return () => {
      turn.current++;
    };
  }, [reload]);

  return { data: state.data, error: state.error, loading: key !== null && state.key !== key, reload };
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Executa uma ação (salvar, excluir...) guardando "ocupado" e a mensagem de erro. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Bibliotech` : 'Bibliotech: organize seus livros, empréstimos e leituras';
  }, [title]);
}
