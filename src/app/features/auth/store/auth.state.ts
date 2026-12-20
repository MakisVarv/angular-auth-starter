import { User } from '../../../shared/models/types';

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
  isResettingPassword: boolean;
  isLoggingOut: boolean;
  registrationStatus: RegistrationStatus;
  forgotPasswordStatus: ForgotPasswordStatus;
  forgotPasswordMessage: string | null;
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
  isResettingPassword: false,
  registrationStatus: 'idle',
  forgotPasswordStatus: 'idle',
  forgotPasswordMessage: null,
};
export type RegistrationStatus = 'idle' | 'success' | 'error';
export type ForgotPasswordStatus = 'idle' | 'submitting' | 'success' | 'error';
