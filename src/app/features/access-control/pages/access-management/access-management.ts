import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { finalize } from 'rxjs';
import { Role } from '../../../../shared/models/types';
import { RolesService } from '../../../../shared/services/roles';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';

@Component({
  imports: [],
  selector: 'app-access-management',
  templateUrl: './access-management.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class AccessManagement implements OnInit {
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly roleService = inject(RolesService);
  readonly isLoading = signal(false);
  readonly roles = signal<Role[]>([]);
  readonly error = signal<string | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  readonly selectedRoleId = signal<string | null>(null);
  readonly selectedRole = computed<Role | null>(() => {
    if (this.selectedRoleId() == null) return null;
    const role = this.roles().find((r) => r.id === this.selectedRoleId());
    return role ?? null;
  });
  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles() {
    this.isLoading.set(true);
    this.error.set(null);
    this.roleService
      .getRoles()
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.roles.set(response);
        },
        error: () => this.error.set('Could not fetch roles'),
      });
  }
}
