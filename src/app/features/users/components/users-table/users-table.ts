import { Component, input, output } from '@angular/core';
import { User } from '../../../../shared/models/types';
import { SortDirection, UserSortField } from '../../types';

@Component({
  imports: [],
  selector: 'app-users-table',
  templateUrl: './users-table.html',
  host: { class: 'overflow-x-auto w-full block' },
})
export class UsersTable {
  readonly users = input.required<User[]>();
  readonly sortField = input.required<UserSortField>();
  readonly sortDirection = input.required<SortDirection>();
  readonly isLoading = input.required<boolean>();
  readonly editableUserIds = input.required<ReadonlySet<string>>();
  readonly sortRequested = output<UserSortField>();
  readonly editRequested = output<User>();
  readonly viewRequested = output<User>();
  readonly columns: { label: string; field: UserSortField }[] = [
    { label: 'First Name', field: 'first_name' },
    { label: 'Last Name', field: 'last_name' },
    { label: 'Email', field: 'email' },
    { label: 'Role', field: 'role' },
    { label: 'Status', field: 'is_active' },
  ];
}
