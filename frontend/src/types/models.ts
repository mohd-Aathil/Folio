import type { Timestamp } from 'firebase/firestore';

export type NotebookRole = 'owner' | 'editor' | 'viewer';

export interface AppUser {
  uid: string;
  username: string;
  displayName: string;
  /** Not stored in Firestore: other signed-in users may read a profile. */
  email?: string;
  avatarUrl: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type SharingPolicy = 'invite' | 'request';

export interface NotebookSharing {
  enabled: boolean;
  policy: SharingPolicy;
  defaultRole: Exclude<NotebookRole, 'owner'>;
}

export interface NotebookSettings {
  /** Font used for text that has no explicit font. */
  defaultFont: string;
  editorCanAddPages: boolean;
  editorCanDeletePages: boolean;
}

export interface Notebook {
  id: string;
  publicId: string;
  title: string;
  description: string;
  coverId: string;
  themeId: string;
  ownerId: string;
  pageCount: number;
  excerpt: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  lastActivityAt: Timestamp | null;
  sharing: NotebookSharing;
  settings: NotebookSettings;
}

export type PageBackground = 'lined' | 'dotted' | 'grid' | 'blank' | 'graph';

export interface Page {
  id: string;
  notebookId: string;
  index: number;
  title: string;
  background: PageBackground;
  updatedAt: Timestamp | null;
  updatedBy: string | null;
}

export interface Member {
  uid: string;
  role: NotebookRole;
  displayName: string;
  username: string;
  email?: string;
  avatarUrl: string | null;
  addedAt: Timestamp | null;
  addedBy: string | null;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'denied' | 'cancelled';

export interface AccessRequest {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  message: string;
  status: AccessRequestStatus;
  requestedAt: Timestamp | null;
  decidedAt?: Timestamp | null;
}

export interface ActivityEvent {
  id: string;
  type:
    | 'notebook.created'
    | 'notebook.shared'
    | 'notebook.unshared'
    | 'member.added'
    | 'member.removed'
    | 'member.role_changed'
    | 'request.received'
    | 'request.approved'
    | 'request.denied'
    | 'page.added'
    | 'page.deleted';
  actorId: string;
  actorName: string;
  at: Timestamp | null;
  detail: string;
}

export interface SharedNotebookRef {
  notebookId: string;
  title: string;
  coverId: string;
  themeId: string;
  ownerId: string;
  ownerDisplayName: string;
  role: NotebookRole;
  updatedAt: Timestamp | null;
}

export interface NotebookIdCard {
  notebookId: string;
  ownerId: string;
  title: string;
  coverId: string;
  themeId: string;
  ownerDisplayName: string;
  sharingEnabled: boolean;
  policy: SharingPolicy;
  updatedAt: Timestamp | null;
}

export interface UserPreferences {
  defaultHandwritingFont: string;
  paperTone: 'warm' | 'soft';
  defaultPageBackground: PageBackground;
}

/** Objects that live on the drawing layer of a page. */
export type CanvasObjectType = 'stroke' | 'image' | 'shape' | 'sticker';

export interface CanvasObjectData {
  id: string;
  type: CanvasObjectType;
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  /** Freehand path data, encoded as a Fabric path command array. */
  path?: unknown[];
  src?: string;
  shape?: 'rect' | 'ellipse' | 'triangle' | 'line';
  text?: string;
  fontSize?: number;
  createdAt: number;
  updatedBy: string;
}

export type CollabStatus = 'connecting' | 'connected' | 'disconnected' | 'denied' | 'unavailable';
