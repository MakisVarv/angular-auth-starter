import { SortDirection, UserSortField, UsersQueryParams } from './../../types';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { Pagination } from '../../../../shared/api/types';
import { Role, User } from '../../../../shared/models/types';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  Subject,
  switchMap,
} from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RolesService } from '../../../../shared/services/roles';
import { UsersTable } from '../../components/users-table/users-table';
import { Dialog } from '@angular/cdk/dialog';
import {
  CreateUserDialog,
  CreateUserDialogData,
} from '../../components/create-user-dialog/create-user-dialog';
import { Store } from '@ngrx/store';
import { selectCurrentUser } from '../../../auth/store/auth.selectors';
import { canAssignRole, canManageUser, hasPermission } from '../../../access-control/authorization';
import { EditUserDialog } from '../../components/edit-user-dialog/edit-user-dialog';
import { Router } from '@angular/router';
@Component({
  imports: [ReactiveFormsModule, UsersTable],
  selector: 'app-users',
  templateUrl: './users.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class Users implements OnInit {
  private readonly userService = inject(UsersService);
  private readonly roleService = inject(RolesService);
  private readonly userDialog = inject(Dialog);
  readonly isLoading = signal(false);
  readonly isLoadingRoles = signal(false);
  readonly users = signal<User[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly assignableRoles = computed(() => {
    const actor = this.currentUser();

    if (this.isLoadingRoles() || !actor) {
      return [];
    }

    return this.roles().filter((role) => canAssignRole(actor, role));
  });
  readonly error = signal<string | null>(null);
  readonly rolesError = signal<string | null>(null);
  readonly pagination = signal<Pagination | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  readonly requestedPage = signal(1);
  readonly pageSize = signal(20);
  readonly search = signal('');
  readonly isActive = signal<boolean | null>(null);
  readonly roleFilter = signal<string | null>(null);
  readonly sortField = signal<UserSortField>('created_at');
  readonly sortDirection = signal<SortDirection>('desc');
  private readonly params = new Subject<UsersQueryParams>();
  readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly Math = Math;
  private readonly store = inject(Store);
  readonly currentUser = this.store.selectSignal(selectCurrentUser);
  private readonly router = inject(Router);
  readonly canCreateUser = computed(() => {
    return hasPermission(this.currentUser(), 'user.create');
  });
  readonly editableUserIds = computed<ReadonlySet<string>>(() => {
    const actor = this.currentUser();

    if (!actor || !hasPermission(actor, 'user.update')) {
      return new Set<string>();
    }
    const editableUsers = this.users()
      .filter((user) => canManageUser(actor, user))
      .map((user) => user.id);
    return new Set<string>(editableUsers);
  });
  readonly sortParam = computed(() => {
    return this.sortDirection() === 'desc' ? '-' + this.sortField() : this.sortField();
  });
  title = 'Users';
  subTitle = 'Manage application users and their access.';
  ngOnInit(): void {
    this.initializeUsersStream();
    this.loadUsers();
    this.loadRoles();
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (value) => {
          this.search.set(value);
          this.requestedPage.set(1);
          this.loadUsers();
        },
      });
  }
  initializeUsersStream() {
    this.params
      .pipe(
        switchMap((query) => {
          this.isLoading.set(true);
          this.error.set(null);
          return this.userService.getUsers(query).pipe(
            catchError(() => {
              this.error.set('Could not fetch users');
              return EMPTY;
            }),
            finalize(() => {
              this.isLoading.set(false);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.users.set(response.items);
          this.pagination.set(response.pagination);
        },
      });
  }
  loadRoles() {
    this.isLoadingRoles.set(true);
    this.rolesError.set(null);
    this.roleService
      .getRoles()
      .pipe(
        finalize(() => {
          this.isLoadingRoles.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.roles.set(response);
        },
        error: () => this.rolesError.set('Could not fetch roles'),
      });
  }
  loadUsers() {
    this.params.next({
      page: this.requestedPage(),
      page_size: this.pageSize(),
      search: this.search(),
      is_active: this.isActive() ?? undefined,
      role: this.roleFilter() ?? undefined,
      sort: this.sortParam(),
    });
  }
  nextPage() {
    if (this.isLoading()) {
      return;
    }
    const pagination = this.pagination();
    if (pagination !== null && pagination.has_next) {
      this.requestedPage.set(pagination.page + 1);
      this.loadUsers();
    }
  }
  previousPage() {
    if (this.isLoading()) {
      return;
    }
    const pagination = this.pagination();
    if (pagination !== null && pagination.has_previous) {
      this.requestedPage.set(pagination.page - 1);
      this.loadUsers();
    }
  }
  changePageSize(size: number) {
    if (this.isLoading()) {
      return;
    }
    this.pageSize.set(size);
    this.requestedPage.set(1);
    this.loadUsers();
  }
  filterByStatus(value: string) {
    if (this.isLoading()) {
      return;
    }
    this.isActive.set(value === 'true' ? true : value === 'false' ? false : null);
    this.requestedPage.set(1);
    this.loadUsers();
  }
  filterByRole(value: string) {
    if (this.isLoading() || this.isLoadingRoles()) {
      return;
    }
    this.roleFilter.set(!value.trim() ? null : value);
    this.requestedPage.set(1);
    this.loadUsers();
  }
  sortBy(field: UserSortField) {
    if (this.isLoading()) {
      return;
    }
    if (this.sortField() === field) {
      const direction = this.sortDirection();
      this.sortDirection.set(direction === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
    this.requestedPage.set(1);
    this.loadUsers();
  }
  openCreateUserDialog() {
    const dialogRef = this.userDialog.open<User>(CreateUserDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: {
        roles: this.assignableRoles(),
      } satisfies CreateUserDialogData,
    });
    dialogRef.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((user) => {
      if (user) {
        this.loadUsers();
      }
    });
  }
  openEditUserDialog(user: User) {
    const dialogRef = this.userDialog.open<User>(EditUserDialog, {
      width: '640px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      disableClose: true,
      data: user,
    });
    dialogRef.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((user) => {
      if (user) {
        this.loadUsers();
      }
    });
  }
  openUserDetails(user: User) {
    if (user) {
      this.router.navigate(['/users', user.id]);
    }
  }
}
