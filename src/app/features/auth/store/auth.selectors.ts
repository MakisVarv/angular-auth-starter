import { createFeatureSelector, createSelector } from '@ngrx/store';
import type { AuthState } from './auth.state';

export const selectAuthState = createFeatureSelector<AuthState>('auth');
export const selectAuthStatus = createSelector(selectAuthState, (state) => {
  return state.status;
});
export const selectIsLoggingIn = createSelector(selectAuthState, (state) => {
  return state.isLoggingIn;
});
export const selectIsUpdatingProfile = createSelector(selectAuthState, (state) => {
  return state.isUpdatingProfile;
});
export const selectIsChangingEmail = createSelector(selectAuthState, (state) => {
  return state.isChangingEmail;
});
export const selectIsChangingPassword = createSelector(selectAuthState, (state) => {
  return state.isChangingPassword;
});
export const selectIsRegistering = createSelector(selectAuthState, (state) => {
  return state.isRegistering;
});
export const selectRegistrationStatus = createSelector(selectAuthState, (state) => {
  return state.registrationStatus;
});
export const selectIsLoggingOut = createSelector(selectAuthState, (state) => {
  return state.isLoggingOut;
});
export const selectIsLoggingOutAll = createSelector(selectAuthState, (state) => {
  return state.isLoggingOutAll;
});
export const selectIsResettingPassword = createSelector(selectAuthState, (state) => {
  return state.isResettingPassword;
});
export const selectCurrentUser = createSelector(selectAuthState, (state) => {
  return state.user;
});
export const selectForgotPasswordStatus = createSelector(selectAuthState, (state) => {
  return state.forgotPasswordStatus;
});
export const selectForgotPasswordMessage = createSelector(selectAuthState, (state) => {
  return state.forgotPasswordMessage;
});
export const selectIsForgettingPassword = createSelector(selectAuthState, (state) => {
  return state.forgotPasswordStatus === 'submitting';
});
