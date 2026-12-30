export type Theme = 'light' | 'dark' | 'system';
export interface Profile extends Person {
  idFirebase: string;
  email: string;
  telefone?: string;
  endereco?: string;
  theme?: Theme;
  notifications?: { push: boolean; email: boolean; loanRequests: boolean; returns: boolean; friends: boolean };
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
  owner_id?: string;
  currentPage?: number;
  rating?: number;
  review?: string;
  readingStartDate?: string | null;
  readingEndDate?: string | null;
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
  pdf_url?: string;
  pdf_name?: string;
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

// ===== Comunidades =====
export type CommunityRole = 'owner' | 'moderator' | 'member';
export interface Community {
  _id: string;
  name: string;
  description: string;
  type: 'open' | 'closed' | 'private';
  category?: string;
  rules?: string[];
  joinQuestions?: string[];
  coverImage?: string;
  ownerId: string;
  memberCount: number;
  postCount: number;
  membership?: { role: CommunityRole } | null;
}
export interface Paged<T> { data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } }
export interface CommunityPost {
  _id: string;
  authorId: Person | null;
  type: 'text' | 'book' | 'poll' | 'progress';
  content: string;
  bookId?: { _id: string; title: string; author: string; image_url?: string } | null;
  pollOptions?: { id: string; text: string; votes: number }[];
  userVote?: string | null;
  pollEndsAt?: string | null;
  currentPage?: number | null;
  totalPages?: number | null;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}
export interface PostComment { _id: string; authorId: Person | null; content: string; createdAt: string; replies?: PostComment[] }

// ===== Desafios =====
export interface Challenge {
  _id: string;
  title: string;
  description?: string;
  type: 'group_reading' | 'books_per_month';
  mode: 'competitive' | 'collaborative';
  targetValue?: number;
  startDate: string;
  endDate: string;
  creatorId: string;
  creatorName: string;
  /** Só os 5 mais adiantados. */
  participants: { userId: string; name: string; photo: string | null; progressValue: number }[];
  participantsCount: number;
  bookId?: string;
  bookTitle: string | null;
  bookAuthor: string | null;
  bookCover: string | null;
  bookPageCount: number | null;
}
export interface ChallengePost {
  _id: string;
  userId?: Person | null;
  type: 'system' | 'review' | 'commentary' | 'progress';
  content: string;
  progressValue?: number | null;
  createdAt: string;
}
