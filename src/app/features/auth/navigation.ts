import { hasPermission } from '../access-control/authorization';
import { User } from '../users/types';

export function getAuthenticatedDestination(user: User): string {
  if (hasPermission(user, 'dashboard.read')) {
    return '/dashboard';
  }
  return '/profile';
}
