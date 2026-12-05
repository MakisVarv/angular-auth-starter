import { Component, computed, inject } from '@angular/core';
import { selectCurrentUser } from '../../../features/auth/store/auth.selectors';
import { Store } from '@ngrx/store';
import { hasAllPermissions } from '../../../features/access-control/authorization';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
  host: {
    class: 'flex shrink-0',
  },
})
export class Sidebar {
  private readonly store = inject(Store);
  readonly user = this.store.selectSignal(selectCurrentUser);
  items = [
    { label: 'Dashboard', to: '/dashboard', permissions: ['dashboard.read'] },
    { label: 'Users', to: '/users', permissions: ['user.read'] },
    {
      label: 'Access Control',
      to: '/accessControl',
      permissions: ['role.read', 'permission.read'],
    },
  ];

  readonly visibleItems = computed(() => {
    const user = this.user();

    return this.items.filter((item) => hasAllPermissions(user, item.permissions));
  });
}
