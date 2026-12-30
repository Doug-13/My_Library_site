/** Texto sem acento e em minúsculas, para comparar buscas. */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** O servidor grava "N/A" e parecidos em campos vazios. */
export const known = (v?: string) => (!v || ['N/A', 'Desconhecido', 'Sem descrição'].includes(v) ? '' : v);
