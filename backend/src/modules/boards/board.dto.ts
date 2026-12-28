import type { BoardRole } from '@prisma/client';
import type { PublicUserDTO } from '../auth/auth.dto';

export interface BoardMemberDTO {
  id: string;
  userId: string;
  role: BoardRole;
  joinedAt: Date;
  user: PublicUserDTO;
}

export interface BoardSummaryDTO {
  id: string;
  title: string;
  description: string | null;
  ownerId: string;
  myRole: BoardRole;
  memberCount: number;
  taskCount: number;
  columnCount: number;
  createdAt: Date;
  updatedAt: Date;
}
