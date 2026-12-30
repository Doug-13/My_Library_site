import { useState } from 'react';
import { Alert, Button, Dialog, Field, FileButton, Select, TextArea, usePreview } from '../../components/ui';
import { api } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import { useProfile } from '../../lib/session';
import { removeFile, uploadImage } from '../../lib/upload';
import type { Community } from '../../lib/types';

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);

export function CommunityForm({ community, onClose, onSaved }: { community?: Community; onClose: () => void; onSaved: (c: Community) => Promise<void> }) {
  const { _id: me } = useProfile();
  const [f, setF] = useState({
    name: community?.name ?? '',
    description: community?.description ?? '',
    category: community?.category ?? '',
    type: community?.type ?? ('open' as Community['type']),
    rules: community?.rules?.join('\n') ?? '',
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();
  const [file, setFile] = useState<File | null>(null);
  const preview = usePreview(file) || community?.coverImage;
  const save = () => run(async () => {
    const coverImage = file ? await uploadImage('community-cover', file) : community?.coverImage;
    const body = { ...f, name: f.name.trim(), description: f.description.trim(), category: f.category.trim(), rules: lines(f.rules), coverImage };
    const saved = community
      ? await api.patch<Community>(`/communities/${community._id}`, body)
      : await api.post<Community>('/communities', { ...body, ownerId: me });
    if (file) await removeFile(community?.coverImage);
    await onSaved(saved);
  });
  return (
    <Dialog title={community ? 'Editar comunidade' : 'Criar comunidade'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {preview && <img className="banner" src={preview} alt="" />}
        <p><FileButton label={preview ? 'Trocar capa' : 'Enviar capa'} accept="image/*" onFile={setFile} /></p>
        <Field label="Nome" required minLength={3} maxLength={80} autoFocus value={f.name} onChange={(e) => set({ name: e.target.value })} />
        <TextArea label="Sobre o que é" required minLength={3} maxLength={1000} value={f.description} onChange={(e) => set({ description: e.target.value })} />
        <Field label="Tema" placeholder="Ex.: Fantasia" value={f.category} onChange={(e) => set({ category: e.target.value })} />
        <Select label="Quem pode entrar" value={f.type} onChange={(e) => set({ type: e.target.value as Community['type'] })}>
          <option value="open">Qualquer pessoa</option>
          <option value="closed">Só com aprovação</option>
          {f.type === 'private' && <option value="private">Particular</option>}
        </Select>
        <TextArea label="Regras, uma por linha" value={f.rules} onChange={(e) => set({ rules: e.target.value })} />
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : community ? 'Salvar' : 'Criar'}</Button></footer>
      </form>
    </Dialog>
  );
}
