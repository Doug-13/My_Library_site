import { Link } from 'react-router-dom';
import { useTitle } from '../lib/hooks';

const PLAY = 'https://play.google.com/store/apps/details?id=com.doug.MyLibrary';

// Lombadas da ilustração: [título, largura, altura, cor de fundo, cor do texto]
const LEFT: [string, number, number, string, string][] = [
  ['Dom Casmurro', 46, 300, '#F3D00F', '#111827'],
  ['Iracema', 34, 262, '#A33A28', '#fff'],
  ['O Cortiço', 54, 322, '#F4EFE2', '#2D3436'],
  ['Helena', 32, 278, '#2F6F73', '#fff'],
];
const RIGHT: [string, number, number, string, string][] = [
  ['Os Sertões', 62, 330, '#1F4E5F', '#fff'],
  ['Senhora', 36, 270, '#4A3F6B', '#fff'],
  ['Quincas Borba', 44, 306, '#F4EFE2', '#2D3436'],
];
const FLOOR = 370;

function Spines({ books, x }: { books: typeof LEFT; x: number }) {
  return books.map(([title, w, h, bg, fg]) => {
    const left = x;
    x += w + 3;
    return (
      <g key={title}>
        <rect x={left} y={FLOOR - h} width={w} height={h} rx="3" fill={bg} />
        <rect x={left} y={FLOOR - h} width={5} height={h} rx="3" fill="#fff" opacity=".22" />
        <rect x={left + w - 7} y={FLOOR - h} width={7} height={h} fill="#000" opacity=".14" />
        <path d={`M${left} ${FLOOR - h + 22}h${w}M${left} ${FLOOR - 24}h${w}`} stroke={fg} strokeWidth="2" opacity=".55" />
        <text transform={`translate(${left + w / 2 + 6} ${FLOOR - 40}) rotate(-90)`} fill={fg} fontSize="18" fontWeight="700">{title}</text>
      </g>
    );
  });
}

/** Prateleira com um vão: o livro que falta está emprestado, e a ficha diz com quem. */
export function Shelf() {
  return (
    <svg className="shelf" viewBox="0 0 520 430" role="img" aria-label="Prateleira de livros com um espaço vazio; no lugar do livro, uma ficha mostra para quem ele foi emprestado e quando volta.">
      <Spines books={LEFT} x={14} />
      <Spines books={RIGHT} x={352} />
      <rect x="192" y="70" width="157" height="300" fill="#1E2426" />
      <path d="M192 370l22-24h113l22 24z" fill="#151A1C" />
      <g transform="rotate(-3 270 235)">
        <rect x="203" y="146" width="136" height="186" rx="6" fill="#000" opacity=".35" />
        <rect x="199" y="140" width="136" height="186" rx="6" fill="#fff" />
        <rect x="199" y="140" width="136" height="34" rx="6" fill="#F3D00F" />
        <rect x="199" y="164" width="136" height="10" fill="#F3D00F" />
        <text x="211" y="163" fontSize="15" fontWeight="800" fill="#111827">Emprestado</text>
        <g fill="#2D3436" fontSize="15">
          <text x="211" y="200" fontWeight="700">A Moreninha</text>
          <text x="211" y="219" fontSize="13" fill="#636E72">Tombo 00042</text>
          <text x="211" y="254" fontSize="13" fill="#636E72">Com</text>
          <text x="211" y="271" fontWeight="700">Mariana</text>
          <text x="211" y="296" fontSize="13" fill="#636E72">Volta em</text>
          <text x="211" y="314" fontWeight="700">14 de março</text>
        </g>
      </g>
      <rect x="0" y="370" width="520" height="22" fill="#8A5A34" />
      <rect x="0" y="370" width="520" height="5" fill="#B57B4B" />
      <rect x="0" y="392" width="520" height="14" fill="#000" opacity=".25" />
    </svg>
  );
}

export default function Home() {
  useTitle('');
  return (
    <div className="home">
      <div className="hero">
        <header className="topbar">
          <span className="brand"><img src="/logo.png" alt="" width="36" height="36" />Bibliotech</span>
          <Link className="btn plain" to="/entrar">Entrar</Link>
        </header>
        <div className="hero-body">
          <div>
            <h1>Saiba onde está cada livro</h1>
            <p>Cuide da sua estante e dos empréstimos da biblioteca da sua escola, do seu bairro ou da sua instituição.</p>
            <p className="actions">
              <Link className="btn primary" to="/entrar?novo=1">Criar conta grátis</Link>
              <a className="btn plain" href={PLAY}>Baixar o app</a>
            </p>
          </div>
          <Shelf />
        </div>
      </div>
      <section className="ways">
        <article>
          <h2>Para a sua estante</h2>
          <p>Os mesmos livros que você já tem no app, agora numa tela maior.</p>
          <ul>
            <li>Cadastre pelo título ou pelo ISBN</li>
            <li>Separe por prateleira e situação de leitura</li>
            <li>Anote para quem emprestou e quando volta</li>
          </ul>
        </article>
        <article className="real">
          <h2>Para bibliotecas de verdade</h2>
          <p>O balcão inteiro no navegador, com a equipe trabalhando junto.</p>
          <ul>
            <li>Vários exemplares por livro, cada um com seu tombo</li>
            <li>Cadastro de leitores com matrícula e histórico</li>
            <li>Empréstimo, renovação e devolução em poucos cliques</li>
            <li>Atrasos à vista logo na abertura do dia</li>
          </ul>
        </article>
      </section>
      <footer className="foot">Bibliotech: conectando pessoas e livros · <a href="/privacidade.html">Política de privacidade</a></footer>
    </div>
  );
}
