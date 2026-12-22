import { Pagination } from '../../shared/api/types';
import { User } from '../../shared/models/types';

export interface UserEditRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
}

export interface UserRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string | null;
  role_id: string;
}
export interface UsersResponse {
  items: User[];
  pagination: Pagination;
}

export interface UsersQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  sort?: string;
  is_active?: boolean;
  role?: string;
}
export type UserSortField =
  'id' | 'first_name' | 'last_name' | 'email' | 'role' | 'is_active' | 'created_at';

export type SortDirection = 'asc' | 'desc';
