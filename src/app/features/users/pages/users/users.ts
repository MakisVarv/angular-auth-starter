import { UsersQueryParams } from './../../types';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { UsersService } from '../../services/users';
import { Pagination } from '../../../../shared/api/types';
import { User } from '../../../../shared/models/types';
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

@Component({
  imports: [ReactiveFormsModule],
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
  readonly search = signal('');
  private readonly params = new Subject<UsersQueryParams>();
  readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly Math = Math;
  title = 'Users';
  subTitle = 'Manage application users and their access.';
  ngOnInit(): void {
    this.initializeUsersStream();
    this.loadUsers();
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
  loadUsers() {
    this.params.next({
      page: this.requestedPage(),
      page_size: this.pageSize(),
      search: this.search(),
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
