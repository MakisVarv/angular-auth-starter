import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { selectAuthStatus, selectCurrentUser } from '../../features/auth/store/auth.selectors';
import { getAuthenticatedDestination } from '../../features/auth/navigation';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  templateUrl: './home.html',
  host: { class: 'flex-1 bg-slate-50' },
})
export class Home {
  private readonly store = inject(Store);
  readonly authStatus = this.store.selectSignal(selectAuthStatus);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  readonly authenticatedDestination = computed(() => {
    const user = this.currentUser();
    if (user === null) return null;
    return getAuthenticatedDestination(user);
  });
  readonly authenticatedLabel = computed(() => {
    const dest = this.authenticatedDestination();
    if (dest == null) return null;
    if (dest == '/dashboard') {
      return 'Go To Dashboard';
    }
    return 'View Profile';
  });
  title = 'Production-oriented starter';
  subTitle = 'Build on a solid foundation';
  description =
    'A reusable application foundation with authentication, role-based access control, user management, and a clean frontend-backend architecture.';
  featuresTitle = 'Core capabilities';
  featuresDescription = 'Common application concerns already organized into a reusable foundation.';
  features = [
    {
      title: 'Authentication',
      description: 'Secure login, registration, session handling, and protected application areas.',
    },
    {
      title: 'Role-Based Access',
      description:
        'Permission-aware routes, navigation, and actions backed by server-side authorization.',
    },
    {
      title: 'User Management',
      description: 'Create, update, activate, deactivate, assign roles, and manage user accounts.',
    },
    {
      title: 'API-Ready Architecture',
      description:
        'A clean separation between frontend and backend designed for scalable application development.',
    },
  ];
}
