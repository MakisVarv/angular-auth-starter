import { createReducer, on } from '@ngrx/store';
import { initialAuthState } from './auth.state';
import {
  changeEmailFailed,
  changeEmailRequested,
  changeEmailSucceeded,
  changePasswordFailed,
  changePasswordRequested,
  changePasswordSucceeded,
  loginFailed,
  loginRequested,
  loginSucceeded,
  logoutAllFailed,
  logoutAllRequested,
  logoutAllSucceeded,
  logoutFailed,
  logoutRequested,
  logoutSucceeded,
  registerFailed,
  registerRequested,
  registerSucceeded,
  restoreSessionFailed,
  restoreSessionRequested,
  restoreSessionSucceeded,
  sessionExpired,
  sessionInvalidated,
  updateProfileFailed,
  updateProfileRequested,
  updateProfileSucceeded,
} from './auth.actions';

export const authReducer = createReducer(
  initialAuthState,

  on(loginSucceeded, (state, action) => {
    return { ...state, user: action.user, status: 'authenticated', isLoggingIn: false };
  }),

  on(loginRequested, (state) => {
    return { ...state, isLoggingIn: true };
  }),

  on(loginFailed, (state) => {
    return { ...state, user: null, status: 'unauthenticated', isLoggingIn: false };
  }),
  on(updateProfileRequested, (state) => {
    return { ...state, isUpdatingProfile: true };
  }),
  on(updateProfileSucceeded, (state, action) => {
    return { ...state, user: action.user, isUpdatingProfile: false };
  }),
  on(updateProfileFailed, (state) => {
    return { ...state, isUpdatingProfile: false };
  }),
  on(changeEmailRequested, (state) => {
    return { ...state, isChangingEmail: true };
  }),
  on(changeEmailSucceeded, (state) => {
    return { ...state, isChangingEmail: false };
  }),
  on(changeEmailFailed, (state) => {
    return { ...state, isChangingEmail: false };
  }),
  on(changePasswordRequested, (state) => {
    return { ...state, isChangingPassword: true };
  }),
  on(changePasswordSucceeded, (state) => {
    return { ...state, isChangingPassword: false };
  }),
  on(changePasswordFailed, (state) => {
    return { ...state, isChangingPassword: false };
  }),
  on(registerSucceeded, (state) => ({
    ...state,
    isRegistering: false,
    registrationStatus: 'success',
  })),

  on(registerFailed, (state) => ({
    ...state,
    isRegistering: false,
    registrationStatus: 'error',
  })),

  on(registerRequested, (state) => ({
    ...state,
    isRegistering: true,
    registrationStatus: 'idle',
  })),

  on(restoreSessionSucceeded, (state, action) => ({
    ...state,
    user: action.user,
    status: 'authenticated',
  })),

  on(restoreSessionFailed, (state) => ({
    ...state,
    user: null,
    status: 'unauthenticated',
  })),

  on(restoreSessionRequested, (state) => ({
    ...state,
    status: 'checking',
  })),
  on(logoutSucceeded, (state) => ({
    ...state,
    user: null,
    isLoggingOut: false,
    status: 'unauthenticated',
  })),

  on(logoutFailed, (state) => ({
    ...state,
    isLoggingOut: false,
  })),

  on(logoutRequested, (state) => ({
    ...state,
    isLoggingOut: true,
  })),
  on(logoutAllSucceeded, (state) => ({
    ...state,
    isLoggingOutAll: false,
  })),

  on(logoutAllFailed, (state) => ({
    ...state,
    isLoggingOutAll: false,
  })),

  on(logoutAllRequested, (state) => ({
    ...state,
    isLoggingOutAll: true,
  })),

  on(sessionExpired, (state) => ({
    ...state,
    user: null,
    status: 'unauthenticated',
  })),
  on(sessionInvalidated, () => ({
    ...initialAuthState,
    status: 'unauthenticated',
  })),
);
