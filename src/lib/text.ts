/** Texto sem acento e em minúsculas, para comparar buscas. */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Coletâneas chegam a ter dezenas de autores: mostramos os primeiros. */
export function byline(authors: string[] = [], max = 3): string {
  return authors.length <= max ? authors.join(', ') : `${authors.slice(0, max).join(', ')} e mais ${authors.length - max}`;
}

/** O servidor grava "N/A" e parecidos em campos vazios. */
export const known = (v?: string) => (!v || ['N/A', 'Desconhecido', 'Sem descrição'].includes(v) ? '' : v);
