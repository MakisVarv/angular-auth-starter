import { User } from '../../shared/models/types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string | null;
}
export interface UpdateProfileData {
  first_name: string;
  last_name: string;
  phone: string | null;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface RefreshTokenResponse {
  access_token: string;
}
export interface ChangeEmailData {
  current_password: string;
  email: string;
}
export interface ChangePasswordData {
  current_password: string;
  new_password: string;
}
export interface ResetPasswordData {
  token: string;
  new_password: string;
}
