import { useState } from 'react';
import { Avatar } from '../components/people';
import { Alert, Button, Dialog, Field, FileButton, LoadError, Loading, Select, TextArea, usePreview } from '../components/ui';
import { api } from '../lib/api';
import { useAction, useLoad, useTitle } from '../lib/hooks';
import { useProfile, useSession } from '../lib/session';
import { removeFile, uploadImage } from '../lib/upload';
import type { Profile, ShelfVisibility, Theme } from '../lib/types';

/** Mesma lista do app (GenreOnboardingModal). */
const GENRES = ['Romance', 'Fantasia', 'Suspense', 'Mistério', 'Terror', 'Ficção científica', 'Aventura', 'Drama', 'Ficção', 'Clássicos', 'Autoajuda', 'Biografia', 'História', 'Negócios', 'Religião', 'HQ / Mangá', 'Infantil', 'Tecnologia'];
const PUSH: ['push' | 'loanRequests' | 'returns' | 'friends', string][] = [
  ['push', 'Receber avisos no celular'], ['loanRequests', 'Pedidos de empréstimo'], ['returns', 'Lembretes de devolução'], ['friends', 'Novidades de amigos'],
];

export default function MyProfile() {
  useTitle('Meu perfil');
  return (
    <>
      <div className="head"><h1>Meu perfil</h1></div>
      <div className="settings">
        <About />
        <div>
          <Preferences />
          <Invite />
          <Import />
          <DeleteAccount />
        </div>
      </div>
    </>
  );
}

function About() {
  const profile = useProfile();
  const { updateProfile } = useSession();
  const [f, setF] = useState({
    nome_completo: profile.nome_completo,
    sobremim: profile.sobremim ?? '',
    telefone: profile.telefone ?? '',
    endereco: profile.endereco ?? '',
    foto_perfil: profile.foto_perfil ?? '',
    generos_favoritos: profile.generos_favoritos ?? [],
    visibilidade_biblioteca: profile.visibilidade_biblioteca ?? ('public' as ShelfVisibility),
  });
  const [done, setDone] = useState(false);
  const set = (patch: Partial<typeof f>) => { setDone(false); setF((old) => ({ ...old, ...patch })); };
  const { busy, error, run } = useAction();
  const [file, setFile] = useState<File | null>(null);
  const preview = usePreview(file);
  const photos = useLoad('avatars', () => api.get<{ id: string; url: string }[]>('/storage/avatars'));
  // Gêneros escolhidos no app que não estão na lista continuam aparecendo.
  const genres = [...new Set([...GENRES, ...f.generos_favoritos])];
  const flip = (g: string) => set({ generos_favoritos: f.generos_favoritos.includes(g) ? f.generos_favoritos.filter((x) => x !== g) : [...f.generos_favoritos, g] });
  return (
    <section>
      <form onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const foto_perfil = file ? await uploadImage('profile', file) : f.foto_perfil;
          const before = profile.foto_perfil;
          updateProfile(await api.patch<Profile>(`/users/id/${profile._id}`, { ...f, foto_perfil, nome_completo: f.nome_completo.trim() }));
          set({ foto_perfil });
          setFile(null);
          setDone(true);
          if (before !== foto_perfil) await removeFile(before);
        });
      }}>
        <div className="photo"><Avatar name={f.nome_completo} photo={preview || f.foto_perfil} size="l" /><span className="stackd"><strong>{f.nome_completo}</strong><small>{profile.email}</small></span></div>
        <p><FileButton label="Enviar uma foto" accept="image/*" onFile={(x) => { setFile(x); setDone(false); }} /></p>
        {!!photos.data?.length && (
          <details>
            <summary>Escolher uma foto pronta</summary>
            <div className="avatars" role="group" aria-label="Fotos prontas">
              {photos.data.map((a, i) => <button key={a.id} type="button" aria-label={`Foto ${i + 1}`} aria-pressed={!file && a.url === f.foto_perfil} onClick={() => { setFile(null); set({ foto_perfil: a.url }); }}><Avatar photo={a.url} /></button>)}
            </div>
          </details>
        )}
        <Field label="Nome completo" required pattern=".*\S.*" value={f.nome_completo} onChange={(e) => set({ nome_completo: e.target.value })} />
        <TextArea label="Sobre mim" maxLength={500} value={f.sobremim} onChange={(e) => set({ sobremim: e.target.value })} />
        <div className="cols">
          <Field label="Telefone" type="tel" hint="Só você vê" value={f.telefone} onChange={(e) => set({ telefone: e.target.value })} />
          <Field label="Endereço" hint="Só você vê" value={f.endereco} onChange={(e) => set({ endereco: e.target.value })} />
        </div>
        <Select label="Quem pode ver minha estante" value={f.visibilidade_biblioteca} onChange={(e) => set({ visibilidade_biblioteca: e.target.value as ShelfVisibility })}>
          <option value="public">Todos no Bibliotech</option>
          <option value="friends">Só amigos</option>
          <option value="private">Só eu</option>
        </Select>
        <h3 id="genres">Gêneros favoritos</h3>
        <div className="chips" role="group" aria-labelledby="genres">
          {genres.map((g) => <button key={g} type="button" aria-pressed={f.generos_favoritos.includes(g)} onClick={() => flip(g)}>{g}</button>)}
        </div>
        <Alert>{error}</Alert>
        <p className="actions gap"><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar perfil'}</Button>{done && <span role="status">Perfil salvo.</span>}</p>
      </form>
    </section>
  );
}

function Preferences() {
  const profile = useProfile();
  const { updateProfile } = useSession();
  const [error, setError] = useState('');
  const n = { push: true, email: false, loanRequests: true, returns: true, friends: true, ...profile.notifications };
  // Muda na hora e volta atrás se o servidor recusar.
  const save = async (body: Partial<Pick<Profile, 'theme' | 'notifications'>>) => {
    const before = { theme: profile.theme, notifications: profile.notifications };
    setError('');
    updateProfile(body);
    try {
      await api.patch(`/users/firebase/${profile.idFirebase}/prefs`, body);
    } catch (e) {
      updateProfile(before);
      setError((e as Error).message);
    }
  };
  // A API troca o objeto inteiro de avisos: mandamos sempre todos os campos.
  const { push, email, loanRequests, returns, friends } = n;
  return (
    <section>
      <h2>Preferências</h2>
      <Select label="Aparência" value={profile.theme ?? 'system'} onChange={(e) => void save({ theme: e.target.value as Theme })}>
        <option value="system">Igual ao aparelho</option>
        <option value="light">Clara</option>
        <option value="dark">Escura</option>
      </Select>
      <h3>Avisos do app no celular</h3>
      {PUSH.map(([k, label]) => (
        <label key={k} className="check"><input type="checkbox" disabled={k !== 'push' && !push} checked={n[k]} onChange={(e) => void save({ notifications: { push, email, loanRequests, returns, friends, [k]: e.target.checked } })} />{label}</label>
      ))}
      <Alert>{error}</Alert>
    </section>
  );
}

interface Referral { code: string; count: number; rewardInviter: number; rewardInvited: number; canRedeem: boolean; shareText: string }

function Invite() {
  const { _id: me } = useProfile();
  const { data, error, loading, reload } = useLoad(me, () => api.get<Referral>(`/engagement/${me}/referral`));
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const { busy, error: failed, run, setError } = useAction();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data!.shareText);
      setNote('Convite copiado. Cole onde quiser enviar.');
    } catch {
      setError('O navegador não deixou copiar. Envie só o código.');
    }
  };
  return (
    <section id="convite">
      <h2>Convidar amigos</h2>
      {loading ? <Loading /> : !data ? <LoadError message={error!} retry={reload} /> : (
        <>
          <p>Seu código é <b className="code">{data.code}</b>. Cada amigo que usar vale {data.rewardInviter} pontos para você e {data.rewardInvited} para ele. {data.count > 0 && `Já entraram ${data.count}.`}</p>
          <p className="actions">
            <Button onClick={() => void copy()}>Copiar convite</Button>
            <a className="btn plain" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(data.shareText)}`}>Enviar pelo WhatsApp</a>
          </p>
          {data.canRedeem && (
            <form className="inline" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.post(`/engagement/${me}/referral/redeem`, { code }); setNote('Código aceito. Vocês agora se seguem.'); setCode(''); await reload(); }); }}>
              <Field label="Recebeu um convite?" placeholder="Código" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              <Button type="submit" disabled={busy}>Usar código</Button>
            </form>
          )}
          <Alert>{failed}</Alert>
          {note && <p role="status">{note}</p>}
        </>
      )}
    </section>
  );
}

function Import() {
  const { _id: me } = useProfile();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const { busy, error, run } = useAction();
  return (
    <section>
      <h2>Trazer livros do Goodreads</h2>
      <p>No Goodreads, abra My Books, depois Import and export, e baixe o arquivo CSV.</p>
      <form className="inline" onSubmit={(e) => {
        e.preventDefault();
        if (!file) return;
        void run(async () => { setResult(null); setResult(await api.post(`/engagement/${me}/import/goodreads`, { csv: await file.text() })); });
      }}>
        <Field label="Arquivo CSV" type="file" accept=".csv,text/csv" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Button type="submit" disabled={busy || !file}>{busy ? 'Importando…' : 'Importar'}</Button>
      </form>
      <Alert>{error}</Alert>
      {result && <p role="status">{result.imported} livros trazidos. {result.skipped > 0 && `${result.skipped} já estavam na estante.`}</p>}
    </section>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <h2>Excluir conta</h2>
      <p>Apaga seu perfil, seus livros e seu histórico, aqui e no app.</p>
      <Button kind="danger" onClick={() => setOpen(true)}>Excluir minha conta</Button>
      {open && <DeleteDialog onClose={() => setOpen(false)} />}
    </section>
  );
}

function DeleteDialog({ onClose }: { onClose: () => void }) {
  const profile = useProfile();
  const { hasPassword, deleteAccount } = useSession();
  const [password, setPassword] = useState('');
  const [sure, setSure] = useState('');
  const { busy, error, run } = useAction();
  return (
    <Dialog title="Excluir conta" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(() => deleteAccount(profile._id, password)); }}>
        <p>Seus livros, empréstimos, anotações, amigos e conquistas são apagados. Não dá para desfazer.</p>
        <p>Bibliotecas e comunidades que você criou passam para outra pessoa da equipe. Se só você participa, elas também são excluídas. O que você publicou em comunidades e desafios continua lá, sem o seu nome.</p>
        {hasPassword() && <Field label="Sua senha" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        <Field label="Para confirmar, escreva EXCLUIR" required pattern="\s*[Ee][Xx][Cc][Ll][Uu][Ii][Rr]\s*" autoComplete="off" value={sure} onChange={(e) => setSure(e.target.value)} />
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="danger" type="submit" disabled={busy || sure.trim().toUpperCase() !== 'EXCLUIR'}>{busy ? 'Excluindo…' : 'Excluir para sempre'}</Button></footer>
      </form>
    </Dialog>
  );
}
