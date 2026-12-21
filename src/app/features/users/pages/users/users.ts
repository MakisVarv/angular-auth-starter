import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { Pagination } from '../../../../shared/api/types';
import { User } from '../../../../shared/models/types';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  imports: [],
  selector: 'app-users',
  styleUrl: './users.css',
  templateUrl: './users.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class Users implements OnInit {
  private readonly userService = inject(UsersService);
  readonly isLoading = signal(false);
  readonly users = signal<User[]>([]);
  readonly error = signal<string | null>(null);
  readonly pagination = signal<Pagination | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  readonly requestedPage = signal(1);
  readonly pageSize = signal(20);
  protected readonly Math = Math;
  title = 'Users';
  subTitle = 'Manage application users and their access.';
  ngOnInit(): void {
    this.loadUsers();
  }
  loadUsers() {
    if (this.isLoading()) {
      return;
    }
    this.isLoading.set(true);
    this.error.set(null);
    this.userService
      .getUsers({ page: this.requestedPage(), page_size: this.pageSize() })
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.users.set(response.items);
          this.pagination.set(response.pagination);
        },
        error: () => this.error.set('Could not fetch users'),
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
}
