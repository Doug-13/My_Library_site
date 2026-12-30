import { useState } from 'react';
import { MyBookSelect } from '../../components/social';
import { Alert, Button, Dialog, Field, Select, TextArea } from '../../components/ui';
import { api } from '../../lib/api';
import { addDays, today } from '../../lib/dates';
import { useAction } from '../../lib/hooks';
import type { Challenge } from '../../lib/types';

export function ChallengeForm({ challenge, onClose, onSaved }: { challenge?: Challenge; onClose: () => void; onSaved: (c: Challenge) => Promise<void> }) {
  const [f, setF] = useState({
    title: challenge?.title ?? '',
    description: challenge?.description ?? '',
    type: challenge?.type ?? ('group_reading' as Challenge['type']),
    mode: challenge?.mode ?? ('competitive' as Challenge['mode']),
    bookId: challenge?.bookId ?? '',
    targetValue: String(challenge?.targetValue ?? ''),
    startDate: challenge?.startDate.slice(0, 10) ?? today(),
    endDate: challenge?.endDate.slice(0, 10) ?? addDays(today(), 30),
  });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const { busy, error, run } = useAction();
  const group = f.type === 'group_reading';
  const save = () => run(async () => {
    const body = {
      title: f.title.trim(), description: f.description.trim(), startDate: f.startDate, endDate: f.endDate,
      targetValue: Number(f.targetValue) || undefined,
    };
    await onSaved(challenge
      ? await api.put<Challenge>(`/challenges/${challenge._id}`, body)
      : await api.post<Challenge>('/challenges', { ...body, type: f.type, mode: f.mode, bookId: group ? f.bookId : undefined }));
  });
  return (
    <Dialog title={challenge ? 'Editar desafio' : 'Criar desafio'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Field label="Nome" required maxLength={120} pattern=".*\S.*" autoFocus value={f.title} onChange={(e) => set({ title: e.target.value })} />
        <TextArea label="Combinados" maxLength={1000} value={f.description} onChange={(e) => set({ description: e.target.value })} />
        {!challenge && (
          <>
            <Select label="Tipo" value={f.type} onChange={(e) => set({ type: e.target.value as Challenge['type'], targetValue: '' })}>
              <option value="group_reading">Ler o mesmo livro</option>
              <option value="books_per_month">Ler vários livros</option>
            </Select>
            {group && <MyBookSelect label="Livro da sua estante" required value={f.bookId} onChange={(bookId, b) => set({ bookId, targetValue: b?.page_count ? String(b.page_count) : f.targetValue })} />}
            <Select label="Modo" value={f.mode} onChange={(e) => set({ mode: e.target.value as Challenge['mode'] })}>
              <option value="competitive">Cada um por si, com ranking</option>
              <option value="collaborative">Todos juntos</option>
            </Select>
          </>
        )}
        <Field label={group ? 'Meta em páginas' : 'Meta em livros'} type="number" required min={1} value={f.targetValue} onChange={(e) => set({ targetValue: e.target.value })} />
        <div className="cols">
          <Field label="Começa em" type="date" required value={f.startDate} onChange={(e) => set({ startDate: e.target.value })} />
          <Field label="Termina em" type="date" required min={f.startDate} value={f.endDate} onChange={(e) => set({ endDate: e.target.value })} />
        </div>
        <Alert>{error}</Alert>
        <footer><Button onClick={onClose}>Cancelar</Button><Button kind="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : challenge ? 'Salvar' : 'Criar'}</Button></footer>
      </form>
    </Dialog>
  );
}
