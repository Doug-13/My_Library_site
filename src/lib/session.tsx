import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError } from './api';
import { auth } from './firebase';
import type { Profile } from './types';

type State =
  | { status: 'loading' }
  | { status: 'out' }
  | { status: 'error'; message: string }
  | { status: 'in'; profile: Profile };

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Este e-mail não é válido.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Entre com ela.',
  'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
  'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de confirmar.',
  'auth/user-mismatch': 'Escolha a mesma conta do Google que você usa aqui.',
  'auth/network-request-failed': 'Sem conexão. Confira sua internet.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.',
  'auth/unauthorized-domain': 'Este endereço ainda não foi autorizado no Firebase.',
};

async function friendly<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e: any) {
    throw new Error(MESSAGES[e?.code] ?? 'Não foi possível entrar. Tente de novo.');
  }
}

function useSessionValue() {
  const [state, setState] = useState<State>({ status: 'loading' });
  // Nome digitado no cadastro: o Firebase avisa do login antes de gravarmos o displayName.
  const newName = useRef('');

  const loadProfile = useCallback(async (user: User) => {
    setState({ status: 'loading' });
    const isCurrent = () => auth.currentUser?.uid === user.uid;
    try {
      let profile: Profile;
      try {
        profile = await api.get<Profile>(`/users/firebase/${user.uid}`);
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 404) throw e;
        // Primeira vez no Bibliotech: cria o perfil (o mesmo usado pelo app).
        profile = await api.post<Profile>('/users/google-login', {
          idFirebase: user.uid,
          nome_completo: newName.current || user.displayName || user.email?.split('@')[0] || 'Usuário',
          email: user.email ?? undefined,
          foto_perfil: user.photoURL ?? undefined,
        });
      }
      if (isCurrent()) setState({ status: 'in', profile });
    } catch (e) {
      if (isCurrent()) setState({ status: 'error', message: (e as Error).message });
    }
  }, []);

  useEffect(
    () => onAuthStateChanged(auth, (user) => (user ? void loadProfile(user) : setState({ status: 'out' }))),
    [loadProfile],
  );

  // Aparência escolhida no perfil (a mesma preferência do app).
  const theme = state.status === 'in' ? state.profile.theme : undefined;
  useEffect(() => {
    document.documentElement.style.colorScheme = theme === 'light' || theme === 'dark' ? theme : '';
  }, [theme]);

  return {
    state,
    updateProfile: (patch: Partial<Profile>) => setState((s) => (s.status === 'in' ? { ...s, profile: { ...s.profile, ...patch } } : s)),
    retry: () => auth.currentUser && loadProfile(auth.currentUser),
    signIn: (email: string, password: string) => friendly(signInWithEmailAndPassword(auth, email.trim(), password)),
    signUp: async (name: string, email: string, password: string) => {
      newName.current = name.trim();
      const { user } = await friendly(createUserWithEmailAndPassword(auth, email.trim(), password));
      await updateProfile(user, { displayName: name.trim() }).catch(() => {});
    },
    google: async () => {
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (e: any) {
        if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
        await friendly(Promise.reject(e));
      }
    },
    resetPassword: (email: string) => friendly(sendPasswordResetEmail(auth, email.trim())),
    signOut: () => signOut(auth),
    /** Quem entra só com o Google não tem senha para confirmar. */
    hasPassword: () => !!auth.currentUser?.providerData.some((p) => p.providerId === 'password'),
    deleteAccount: async (id: string, password: string) => {
      const user = auth.currentUser!;
      // Confirma a identidade antes de apagar qualquer coisa; o Firebase também exige login recente.
      await friendly(password
        ? reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password))
        : reauthenticateWithPopup(user, new GoogleAuthProvider()));
      await api.del(`/users/id/${id}`);
      // Os dados já saíram. Se o login resistir, ao menos encerramos a sessão.
      await deleteUser(user).catch(() => signOut(auth));
    },
  };
}

const Ctx = createContext<ReturnType<typeof useSessionValue> | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useSessionValue()}>{children}</Ctx.Provider>;
}

export function useSession() {
  return useContext(Ctx)!;
}

/** Perfil de quem está logado. Use só dentro das páginas protegidas. */
export function useProfile(): Profile {
  const { state } = useSession();
  if (state.status !== 'in') throw new Error('Página acessada sem login');
  return state.profile;
}
