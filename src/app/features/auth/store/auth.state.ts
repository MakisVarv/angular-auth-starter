import type { User } from '../../users/types';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  user: User | null;
  status: AuthStatus;
  isLoggingIn: boolean;
  isRegistering: boolean;
  isUpdatingProfile: boolean;
  isLoggingOutAll: boolean;
  isChangingEmail: boolean;
  isChangingPassword: boolean;
  isLoggingOut: boolean;
  registrationStatus: RegistrationStatus;
}

export const initialAuthState: AuthState = {
  user: null,
  status: 'checking',
  isLoggingIn: false,
  isRegistering: false,
  isUpdatingProfile: false,
  isChangingEmail: false,
  isChangingPassword: false,
  isLoggingOutAll: false,
  isLoggingOut: false,
  registrationStatus: 'idle',
};
export type RegistrationStatus = 'idle' | 'success' | 'error';
