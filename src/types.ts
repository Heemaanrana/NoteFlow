export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface SharedNoteResult {
  note: Note;
  sharedBy: string;
  permission: 'view' | 'edit';
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AIResponse {
  result: string;
  action: 'summarize' | 'improve' | 'extract' | 'tags';
}
