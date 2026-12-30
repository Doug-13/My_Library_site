import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { formatDay, today } from '../lib/dates';
import type { PersonalBook } from '../lib/types';
import { cloth, Cover, coverUrl } from './ui';

const LIMIT = 30;
/** Com poucos livros, eles ficam de frente para a estante não parecer vazia. */
const FEW = 4;

/** Os livros da pessoa em pé. A grossura vem do número de páginas; livro emprestado deixa uma ficha no lugar. */
export function Shelf({ books }: { books: PersonalBook[] }) {
  const few = books.length <= FEW;
  return (
    <ul className="spines" aria-label="Sua estante">
      {books.slice(0, LIMIT).map((b) => <li key={b._id}><Book book={b} front={few} /></li>)}
      {few && <li><Link to="/acervo?novo=1" className="vacant"><b aria-hidden="true">+</b>Adicionar livro</Link></li>}
    </ul>
  );
}

function Book({ book: b, front }: { book: PersonalBook; front: boolean }) {
  const [broken, setBroken] = useState(false);
  const loan = b.loans.find((l) => l.status === 'Pendente');
  if (loan) {
    return (
      <Link to={`/acervo/${b._id}`} className="slip">
        <strong>{b.title}</strong>
        <span>Com {loan.borrowerName}</span>
        <span className={loan.returnDate.slice(0, 10) < today() ? 'late' : ''}>Volta em {formatDay(loan.returnDate)}</span>
      </Link>
    );
  }
  if (front) return <Link to={`/acervo/${b._id}`} className="front" aria-label={b.title}><Cover src={b.image_url} title={b.title} size="l" /></Link>;
  const url = broken ? '' : coverUrl(b.image_url);
  const style = {
    '--w': `${Math.round(Math.min(84, Math.max(50, 40 + (b.page_count || 240) / 14)))}px`,
    '--h': (80 + ([...b.title].reduce((n, c) => n + c.charCodeAt(0), 0) % 19)) / 100,
    backgroundColor: cloth(b.title),
  } as CSSProperties;
  // A lombada usa a cor da própria capa (imagem desfocada) e mostra um pedaço dela no alto; ao passar o mouse, o livro vira de frente.
  return (
    <Link to={`/acervo/${b._id}`} className={url ? 'spine art' : 'spine'} style={style} title={`${b.title}, ${b.author}`}>
      {url && <><img className="tint" src={url} alt="" /><img className="face" src={url} alt="" onError={() => setBroken(true)} /></>}
      <span>{b.title}</span>
    </Link>
  );
}
