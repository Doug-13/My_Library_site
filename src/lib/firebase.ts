import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

const env = import.meta.env;

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
auth.languageCode = 'pt-BR';

// Só para desenvolvimento: VITE_AUTH_EMULATOR=http://127.0.0.1:9099 no .env.local
if (env.DEV && env.VITE_AUTH_EMULATOR) {
  connectAuthEmulator(auth, env.VITE_AUTH_EMULATOR, { disableWarnings: true });
}
