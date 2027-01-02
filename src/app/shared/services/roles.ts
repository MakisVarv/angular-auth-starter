import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Role } from '../models/types';
import { Observable } from 'rxjs';

@Service()
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly roleUrl = `${environment.apiUrl}/roles`;
  getRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(`${this.roleUrl}`);
  }

  getRole(roleId: string): Observable<Role> {
    return this.http.get<Role>(`${this.roleUrl}/${roleId}`);
  }

  createRole(payload: {
    name: string;
    description: string | null;
    level: number;
  }): Observable<Role> {
    return this.http.post<Role>(`${this.roleUrl}`, payload);
  }

  updateRole(
    roleId: string,
    payload: {
      name?: string;
      description?: string | null;
      level?: number;
    },
  ): Observable<Role> {
    return this.http.patch<Role>(`${this.roleUrl}/${roleId}`, payload);
  }
  addPermissionToRole(roleId: string, permissionId: string): Observable<Role> {
    return this.http.post<Role>(`${this.roleUrl}/${roleId}/permissions`, {
      permission_id: permissionId,
    });
  }

  removePermissionFromRole(roleId: string, permissionId: string): Observable<Role> {
    return this.http.delete<Role>(`${this.roleUrl}/${roleId}/permissions/${permissionId}`);
  }
  deleteRole(roleId: string): Observable<void> {
    return this.http.delete<void>(`${this.roleUrl}/${roleId}`);
  }
}
