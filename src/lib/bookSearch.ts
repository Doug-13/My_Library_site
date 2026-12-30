import { api } from './api';
import type { BookInfo } from './types';

/** Open Library: não precisa de chave. Usado quando o Google Books falha ou não acha nada. */
async function openLibrary(q: string): Promise<BookInfo[]> {
  const digits = q.replace(/[-\s]/g, '');
  const isIsbn = /^(\d{9}[\dXx]|\d{13})$/.test(digits);
  const params = new URLSearchParams({
    ...(isIsbn ? { isbn: digits } : { q }),
    limit: '12',
    fields: 'title,author_name,isbn,publisher,first_publish_year,subject,cover_i,number_of_pages_median',
  });
  const res = await fetch(`https://openlibrary.org/search.json?${params}`);
  if (!res.ok) throw new Error();
  const { docs = [] } = await res.json();
  return docs.map((d: any) => ({
    title: d.title ?? '',
    author: (d.author_name ?? []).slice(0, 3).join(', '),
    isbn: isIsbn ? digits : (d.isbn?.find((i: string) => i.length === 13) ?? ''),
    publisher: d.publisher?.[0] ?? '',
    publishedDate: d.first_publish_year ? String(d.first_publish_year) : '',
    category: '',
    description: '',
    image_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
    page_count: d.number_of_pages_median ?? 0,
  }));
}

export async function searchBooks(q: string): Promise<BookInfo[]> {
  const google = await api.get<BookInfo[]>(`/libraries/book-search?q=${encodeURIComponent(q)}`).catch(() => []);
  if (google.length) return google;
  try {
    return await openLibrary(q);
  } catch {
    throw new Error('A busca de livros está indisponível agora. Você pode preencher os dados à mão.');
  }
}
