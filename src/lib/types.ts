export interface Profile {
  _id: string;
  nome_completo: string;
  email: string;
  foto_perfil?: string;
}

// ===== Biblioteca pessoal (mesmos dados do app) =====
export interface PersonalLoan {
  _id: string;
  idBook: string;
  borrowerName: string;
  loanDate: string;
  returnDate: string;
  status: 'Pendente' | 'Devolvido';
}
export type ReadingStatus = 'não lido' | 'lendo' | 'lido';
export interface PersonalBook {
  _id: string;
  title: string;
  author: string;
  isbn?: string;
  publisher?: string;
  publishedDate?: string;
  description?: string;
  image_url?: string;
  page_count?: number;
  visibility?: 'public' | 'private';
  status?: ReadingStatus;
  prateleira?: string;
  genre?: string;
  notes?: string;
  book_format?: 'physical' | 'pdf';
  loans: PersonalLoan[];
}

/** Resultado de busca usado para preencher um cadastro. */
export interface BookInfo {
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  publishedDate: string;
  category: string;
  description: string;
  image_url: string;
  page_count: number;
}

// ===== Bibliotecas reais =====
export type Role = 'admin' | 'librarian';
export interface Library {
  _id: string;
  name: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  role: Role;
  settings: { loanDays: number; maxLoansPerReader: number; maxRenewals: number; blockOverdue: boolean };
}
export type CopyStatus = 'available' | 'loaned' | 'maintenance' | 'lost';
export interface Copy {
  _id: string;
  titleId: string;
  code: string;
  location: string;
  status: CopyStatus;
}
export interface AvailableCopy extends Copy {
  title: string;
  author: string;
  image_url: string;
}
export interface Title {
  _id: string;
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  publishedDate: string;
  category: string;
  description?: string;
  image_url: string;
}
export interface TitleRow extends Title {
  copies: number;
  available: number;
}
export interface TitleDetail extends Title {
  copies: Copy[];
  loans: Loan[];
}
export interface Reader {
  _id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  blocked: boolean;
}
export interface ReaderRow extends Reader {
  activeLoans: number;
  overdueLoans: number;
}
export interface ReaderDetail extends Reader {
  loans: Loan[];
}
export interface Loan {
  _id: string;
  copyId: string;
  titleId: string;
  readerId: string;
  bookTitle: string;
  copyCode: string;
  readerName: string;
  loanDate: string;
  dueDate: string;
  returnedDate: string | null;
  status: 'active' | 'returned';
  renewals: number;
}
export interface Page<T> {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
}
export interface Dashboard {
  today: string;
  titles: number;
  copies: Record<CopyStatus, number>;
  readers: number;
  activeLoans: number;
  overdue: number;
  dueToday: number;
  nextDue: Loan[];
  loansPerMonth: { month: string; total: number }[];
  topTitles: { titleId: string; title: string; total: number }[];
}
export interface Member {
  memberId: string;
  role: Role;
  isCreator: boolean;
  name: string;
  email: string;
  photo: string;
}

// ===== Pessoas =====
export type ShelfVisibility = 'public' | 'friends' | 'private';
export interface Person {
  _id: string;
  nome_completo: string;
  username?: string;
  foto_perfil?: string;
  sobremim?: string;
  generos_favoritos?: string[];
  visibilidade_biblioteca?: ShelfVisibility;
}
export interface Connection {
  /** isFollowing: eu sigo. isFollowedByMe: na API, quer dizer que a pessoa me segue. */
  user: Person & { isFollowing: boolean; isFollowedByMe: boolean; isMutual: boolean };
}
export interface Notice {
  _id: string;
  recipient_id: string;
  created_at: string;
  user_id?: string;
  messageType: string;
  message?: string;
  /** Id do desafio ou da comunidade. */
  challenge_id?: string | null;
  nome_completo?: string;
  foto_perfil?: string;
  titleBook?: string;
  titleChallenge?: string;
  status?: 'read' | 'unread';
  read_at?: string | null;
}
export interface Badge { code: string; name: string; description: string; category: string; rarity: string; icon?: string }
export interface Summary {
  points: number;
  booksAdded: number;
  booksCompleted: number;
  pagesRead: number;
  friendsCount: number;
  currentStreak: number;
}
export interface JournalEntry {
  _id: string;
  type: 'comment' | 'highlight' | 'scribble' | 'memory';
  visibility: 'public' | 'private';
  content: string;
  page?: number;
  createdAt: string;
}
