import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { formatDay, today } from '../lib/dates';
import type { PersonalBook } from '../lib/types';
import { cloth } from './ui';

const LIMIT = 40;

/** Os livros da pessoa em pé na prateleira. A grossura vem do número de páginas; livro emprestado deixa uma ficha no lugar. */
export function Shelf({ books }: { books: PersonalBook[] }) {
  return (
    <ul className="spines" aria-label="Sua estante">
      {books.slice(0, LIMIT).map((b, i) => {
        const loan = b.loans.find((l) => l.status === 'Pendente');
        const height = 78 + ([...b.title].reduce((n, c) => n + c.charCodeAt(0), 0) % 21);
        const style = {
          '--w': `${Math.round(Math.min(68, Math.max(32, 24 + (b.page_count || 240) / 13)))}px`,
          '--h': `${height}%`, '--i': i, backgroundColor: loan ? undefined : cloth(b.title),
        } as CSSProperties;
        return (
          <li key={b._id}>
            {loan ? (
              <Link to={`/acervo/${b._id}`} className="slip" style={style}>
                <strong>{b.title}</strong>
                <span>Com {loan.borrowerName}</span>
                <span className={loan.returnDate.slice(0, 10) < today() ? 'late' : ''}>Volta em {formatDay(loan.returnDate)}</span>
              </Link>
            ) : <Link to={`/acervo/${b._id}`} className="spine" style={style} title={`${b.title}, ${b.author}`}><span>{b.title}</span></Link>}
          </li>
        );
      })}
    </ul>
  );
}
