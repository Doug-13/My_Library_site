import {
  useEffect,
  useId,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { useAction } from '../lib/hooks';

type Kind = 'primary' | 'plain' | 'danger' | 'quiet';
export function Button({ kind = 'plain', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind }) {
  return <button type="button" {...p} className={`btn ${kind} ${className}`} />;
}

export function Field({ label, hint, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? `${id}h` : undefined} {...p} />
      {hint && <small id={`${id}h`}>{hint}</small>}
    </div>
  );
}
export function Select({ label, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...p}>{children}</select>
    </div>
  );
}
export function TextArea({ label, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={3} {...p} />
    </div>
  );
}
export function Search({ label, value, onChange, ...p }: { label: string; value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  return (
    <input {...p} className="search" type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return children ? <p className="alert" role="alert">{children}</p> : null;
}

/** Janela modal nativa: Esc fecha e o foco fica preso dentro dela. */
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-labelledby={id} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }}>
      <header>
        <h2 id={id}>{title}</h2>
        <button type="button" className="close" aria-label="Fechar" onClick={onClose}>×</button>
      </header>
      {children}
    </dialog>
  );
}

export function Confirm({ title, children, action, onConfirm, onClose }: { title: string; children: ReactNode; action: string; onConfirm: () => Promise<unknown>; onClose: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <Alert>{error}</Alert>
      <footer>
        <Button onClick={onClose}>Cancelar</Button>
        <Button kind="danger" disabled={busy} onClick={() => run(async () => { await onConfirm(); onClose(); })}>{busy ? 'Aguarde…' : action}</Button>
      </footer>
    </Dialog>
  );
}

export function Loading() {
  return <p className="loading" role="status">Carregando…</p>;
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="empty" role="alert">
      <p>{message}</p>
      <Button onClick={retry}>Tentar de novo</Button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <svg viewBox="0 0 168 96" aria-hidden="true">
        <path fill="#1f4e5f" d="M22 14h18v70H22z" /><path fill="#f3d00f" d="M42 26h14v58H42z" /><path fill="#a33a28" d="M58 8h22v76H58z" />
        <path fill="#2f6f73" d="m101 24 15-5 21 61-15 5z" />
        <path fill="#fff" opacity=".45" d="M25 24h12v3H25zM25 70h12v3H25zM61 20h16v3H61zM61 68h16v3H61zM45 36h8v3h-8z" />
        <path fill="#8a5a34" d="M4 84h160v7H4z" />
      </svg>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function Tag({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={`tag ${tone}`}>{children}</span>;
}

/** Livro sem capa ganha sempre a mesma cor de tecido, tirada do título. */
const CLOTH = ['#1f4e5f', '#a33a28', '#2f6f73', '#27583c', '#4a3f6b', '#2d3436'];
export const cloth = (title: string) => CLOTH[[...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % CLOTH.length];

// edge=curl: o Google desenha uma dobra no canto da capa.
export const coverUrl = (src?: string) => src?.replace(/^http:/, 'https:').replace(/&edge=curl/, '');

export function Cover({ src, title, size = 'm' }: { src?: string; title: string; size?: 's' | 'c' | 'm' | 'l' }) {
  const url = coverUrl(src);
  return (
    <span className={`cover ${size}`} style={{ backgroundColor: cloth(title) }} aria-hidden="true">
      <span>{title}</span>
      {url && <img key={url} src={url} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (last === 1) return null;
  return (
    <nav className="pager" aria-label="Páginas">
      <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</Button>
      <span>Página {page} de {last}</span>
      <Button disabled={page >= last} onClick={() => onPage(page + 1)}>Próxima</Button>
    </nav>
  );
}

export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

/** Barra de progresso com o texto ao lado, legível sem depender da cor. */
export function Meter({ label, note, value, max, big }: { label: string; note?: string; value: number; max: number; big?: boolean }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <span className={big ? 'meter big' : 'meter'}>
      <span><span>{label}</span>{note && <b className="num">{note}</b>}</span>
      <i aria-hidden="true"><i style={{ width: `${pct}%` }} /></i>
    </span>
  );
}

/** Endereço temporário para mostrar um arquivo escolhido antes de enviar. */
export function usePreview(file: File | null): string {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

export function FileButton({ label, accept, onFile }: { label: string; accept: string; onFile: (f: File) => void }) {
  return (
    <label className="btn plain filebtn">
      {label}
      <input type="file" accept={accept} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
    </label>
  );
}
