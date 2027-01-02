import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Permission } from '../../../shared/models/types';

@Service()
export class PermissionsService {
  private readonly http = inject(HttpClient);
  private readonly permissionUrl = `${environment.apiUrl}/permissions`;
  getPermissions(): Observable<Permission[]> {
    return this.http.get<Permission[]>(`${this.permissionUrl}`);
  }

  getPermission(permissionId: string): Observable<Permission> {
    return this.http.get<Permission>(`${this.permissionUrl}/${permissionId}`);
  }
}
