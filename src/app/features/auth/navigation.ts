import { User } from '../../shared/models/types';
import { hasPermission } from '../access-control/authorization';

export function getAuthenticatedDestination(user: User): string {
  if (hasPermission(user, 'dashboard.read')) {
    return '/dashboard';
  }
  return '/profile';
}
