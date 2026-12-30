import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/people';
import { Alert, Button, Chips, Empty, LoadError, Loading } from '../components/ui';
import { api, qs } from '../lib/api';
import { formatMoment } from '../lib/dates';
import { useAction, useTitle } from '../lib/hooks';
import { isUnread, useNotices } from '../lib/notices';
import type { Notice } from '../lib/types';

type Group = 'people' | 'loans' | 'challenges' | 'communities' | 'books';
function group({ messageType: t }: Notice): Group {
  if (t.startsWith('community')) return 'communities';
  if (t.startsWith('challenge')) return 'challenges';
  if (t.startsWith('loan') || t === 'returnReminder') return 'loans';
  return t === 'bookAdded' ? 'books' : 'people';
}

function text(n: Notice): string {
  const who = n.nome_completo || 'Alguém';
  if (n.messageType === 'newFollower') return `${who} começou a seguir você.`;
  if (n.messageType === 'loanRequest') return `${who} pediu emprestado ${n.titleBook ? `“${n.titleBook}”` : 'um livro seu'}.`;
  if (n.messageType === 'bookAdded') return `${who} adicionou ${n.titleBook ? `“${n.titleBook}”` : 'um livro novo'}.`;
  if (n.message) return n.message;
  if (n.messageType === 'challengeInvite') return `${who} convidou você para o desafio ${n.titleChallenge ?? ''}`.trim() + '.';
  return `Novidade de ${who}.`;
}

function target(n: Notice): string | null {
  switch (group(n)) {
    case 'loans': return n.messageType === 'loanRequest' ? `/acervo${qs({ q: n.titleBook ?? '' })}` : '/emprestimos';
    case 'communities': return n.challenge_id ? `/comunidades/${n.challenge_id}` : '/comunidades';
    // O convite se aceita na lista; antes disso a página do desafio é fechada.
    case 'challenges': return n.challenge_id && n.messageType !== 'challengeInvite' ? `/desafios/${n.challenge_id}` : '/desafios';
    default: return n.user_id ? `/pessoas/${n.user_id}` : null;
  }
}

export default function Notices() {
  useTitle('Mensagens');
  const { data, error, loading, reload, unread } = useNotices();
  const [filter, setFilter] = useState<Group | 'all'>('all');
  const navigate = useNavigate();
  const action = useAction();
  if (loading) return <Loading />;
  if (!data) return <LoadError message={error!} retry={reload} />;

  const rows = data
    .filter((n) => filter === 'all' || group(n) === filter)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const read = (n: Notice) => api.put(`/notifications/${n._id}/read`, {});
  const open = (n: Notice) => {
    if (isUnread(n)) void read(n).then(reload, () => {});
    const to = target(n);
    if (to) navigate(to);
  };
  return (
    <>
      <div className="head">
        <h1>Mensagens</h1>
        {unread > 0 && (
          <Button disabled={action.busy} onClick={() => void action.run(async () => { await Promise.all(data.filter(isUnread).map(read)); await reload(); })}>
            {action.busy ? 'Aguarde…' : 'Marcar tudo como lido'}
          </Button>
        )}
      </div>
      <Alert>{action.error}</Alert>
      <Chips label="Tipo" value={filter} onChange={setFilter} options={[['all', 'Todos'], ['people', 'Pessoas'], ['loans', 'Empréstimos'], ['challenges', 'Desafios'], ['communities', 'Comunidades'], ['books', 'Livros']]} />
      {rows.length === 0 ? <Empty title="Nenhuma mensagem"><p>Seguidores, pedidos de empréstimo e convites aparecem aqui.</p></Empty> : (
        <ul className="notices">
          {rows.map((n) => (
            <li key={n._id}>
              <button type="button" className={isUnread(n) ? 'new' : ''} onClick={() => open(n)}>
                <Avatar name={n.nome_completo} photo={n.foto_perfil} />
                <span className="stackd"><span>{text(n)}</span><small>{formatMoment(n.created_at)}{isUnread(n) && ', não lido'}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
