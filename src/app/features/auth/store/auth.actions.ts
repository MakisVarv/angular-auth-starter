import { createAction, props } from '@ngrx/store';
import { User } from '../../users/types';
import {
  ChangeEmailData,
  ChangePasswordData,
  LoginCredentials,
  RegisterCredentials,
  ResetPasswordData,
  UpdateProfileData,
} from '../types';

export const loginSucceeded = createAction('[Auth] Login Succeeded', props<{ user: User }>());
export const loginRequested = createAction(
  '[Auth] Login Requested',
  props<{ credentials: LoginCredentials }>(),
);
export const loginFailed = createAction('[Auth] Login Failed', props<{ message: string }>());
export const updateProfileSucceeded = createAction(
  '[Auth] Update Profile Succeeded',
  props<{ user: User }>(),
);
export const updateProfileRequested = createAction(
  '[Auth] Update Profile Requested',
  props<{ data: UpdateProfileData }>(),
);
export const updateProfileFailed = createAction(
  '[Auth] Update Profile Failed',
  props<{ message: string }>(),
);
export const registerSucceeded = createAction('[Auth] Register Succeeded', props<{ user: User }>());
export const registerRequested = createAction(
  '[Auth] Register Requested',
  props<{ credentials: RegisterCredentials }>(),
);
export const registerFailed = createAction('[Auth] Register Failed', props<{ message: string }>());
export const changeEmailSucceeded = createAction(
  '[Auth] Change email Succeeded',
  props<{ message: string }>(),
);
export const changeEmailRequested = createAction(
  '[Auth] Change email Requested',
  props<{ data: ChangeEmailData }>(),
);
export const changeEmailFailed = createAction(
  '[Auth] Change email Failed',
  props<{ message: string }>(),
);
export const changePasswordSucceeded = createAction(
  '[Auth] Change Password Succeeded',
  props<{ message: string }>(),
);
export const changePasswordRequested = createAction(
  '[Auth] Change Password Requested',
  props<{ data: ChangePasswordData }>(),
);
export const changePasswordFailed = createAction(
  '[Auth] Change Password Failed',
  props<{ message: string }>(),
);
export const restoreSessionSucceeded = createAction(
  '[Auth] Restore Session Succeeded',
  props<{ user: User }>(),
);
export const restoreSessionRequested = createAction('[Auth] Restore Session Requested');
export const restoreSessionFailed = createAction('[Auth] Restore Session Failed');
export const logoutSucceeded = createAction('[Auth] Logout Succeeded');
export const logoutRequested = createAction('[Auth] Logout Requested');
export const logoutFailed = createAction('[Auth] Logout Failed', props<{ message: string }>());
export const logoutAllSucceeded = createAction('[Auth] Logout All Succeeded');
export const logoutAllRequested = createAction(
  '[Auth] Logout All Requested',
  props<{ current_password: string }>(),
);
export const logoutAllFailed = createAction(
  '[Auth] Logout All Failed',
  props<{ message: string }>(),
);
export const forgotPasswordSucceeded = createAction(
  '[Auth] Forgot password Succeeded',
  props<{ message: string }>(),
);
export const forgotPasswordRequested = createAction(
  '[Auth] Forgot password Requested',
  props<{ email: string }>(),
);
export const forgotPasswordFailed = createAction(
  '[Auth] Forgot password Failed',
  props<{ message: string }>(),
);
export const forgotPasswordStateReset = createAction('[Auth] Forgot password State reset');
export const resetPasswordRequested = createAction(
  '[Auth] Reset password Requested',
  props<{ data: ResetPasswordData }>(),
);
export const resetPasswordFailed = createAction(
  '[Auth] Reset password Failed',
  props<{ message: string }>(),
);
export const resetPasswordSucceeded = createAction(
  '[Auth] Reset password Succeeded',
  props<{ message: string }>(),
);
export const sessionExpired = createAction('[Auth] Session Expired');
export const sessionInvalidated = createAction('[Auth] Session Invalidated');
