import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { UserEditRequest, UserRequest, UsersQueryParams, UsersResponse } from '../types';
import { Observable } from 'rxjs';
import { User } from '../../../shared/models/types';

@Service()
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly userUrl = `${environment.apiUrl}/users`;

  getUsers(params: UsersQueryParams): Observable<UsersResponse> {
    let httpParams = new HttpParams();

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        httpParams = httpParams.set(key, value);
      }
    }
    return this.http.get<UsersResponse>(`${this.userUrl}`, { params: httpParams });
  }

  getUser(userId: string): Observable<User> {
    return this.http.get<User>(`${this.userUrl}/${userId}`);
  }

  createUser(payload: UserRequest): Observable<User> {
    return this.http.post<User>(`${this.userUrl}`, payload);
  }

  updateUser(userId: string, payload: UserEditRequest): Observable<User> {
    return this.http.patch<User>(`${this.userUrl}/${userId}`, payload);
  }
  updateUserStatus(userId: string, isActive: boolean): Observable<User> {
    return this.http.patch<User>(`${this.userUrl}/${userId}/status`, { is_active: isActive });
  }
  changeUserRole(userId: string, roleId: string): Observable<User> {
    return this.http.patch<User>(`${this.userUrl}/${userId}/role`, { role_id: roleId });
  }
  deleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.userUrl}/${userId}`);
  }
}
