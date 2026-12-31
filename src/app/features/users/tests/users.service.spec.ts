import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { UsersService } from '../services/users';
import { UserEditRequest, UserRequest, UsersResponse } from '../types';
import { User } from '../../../shared/models/types';
import { environment } from '../../../../environments/environment';

describe('UsersService', () => {
  let service: UsersService;
  let httpTesting: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/users`;

  const user: User = {
    id: 'user-1',
    first_name: 'Test',
    last_name: 'User',
    email: 'user@example.com',
    phone: null,
    is_active: true,
    role: {
      id: 'role-1',
      name: 'User',
      description: 'Default user role',
      level: 1,
      permissions: [],
    },
  };

  const usersResponse: UsersResponse = {
    items: [user],
    pagination: {
      page: 1,
      page_size: 20,
      total: 1,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [UsersService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(UsersService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  describe('getUsers', () => {
    it('should retrieve users without query parameters', async () => {
      const result = firstValueFrom(service.getUsers({}));

      const request = httpTesting.expectOne(apiUrl);

      expect(request.request.method).toBe('GET');
      expect(request.request.params.keys()).toEqual([]);

      request.flush(usersResponse);

      expect(await result).toEqual(usersResponse);
    });

    it('should serialize all provided query parameters', async () => {
      const result = firstValueFrom(
        service.getUsers({
          page: 1,
          page_size: 20,
          search: 'Test',
          sort: '-created_at',
          is_active: true,
          role: 'User',
        }),
      );

      const request = httpTesting.expectOne((req) => req.url === apiUrl);

      expect(request.request.method).toBe('GET');

      const params = request.request.params;

      expect(params.get('page')).toBe('1');
      expect(params.get('page_size')).toBe('20');
      expect(params.get('search')).toBe('Test');
      expect(params.get('sort')).toBe('-created_at');
      expect(params.get('is_active')).toBe('true');
      expect(params.get('role')).toBe('User');

      request.flush(usersResponse);

      expect(await result).toEqual(usersResponse);
    });

    it('should exclude undefined query parameters', async () => {
      const result = firstValueFrom(
        service.getUsers({
          page: 1,
          search: undefined,
          role: undefined,
          is_active: undefined,
        }),
      );

      const request = httpTesting.expectOne((req) => req.url === apiUrl);

      expect(request.request.params.keys()).toEqual(['page']);
      expect(request.request.params.get('page')).toBe('1');

      request.flush(usersResponse);

      await result;
    });

    it('should preserve false when filtering inactive users', async () => {
      const result = firstValueFrom(
        service.getUsers({
          is_active: false,
        }),
      );

      const request = httpTesting.expectOne((req) => req.url === apiUrl);

      expect(request.request.params.has('is_active')).toBe(true);
      expect(request.request.params.get('is_active')).toBe('false');

      request.flush({
        ...usersResponse,
        items: [{ ...user, is_active: false }],
      });

      expect((await result).items[0].is_active).toBe(false);
    });
  });

  describe('getUser', () => {
    it('should retrieve a user by ID', async () => {
      const result = firstValueFrom(service.getUser(user.id));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}`);

      expect(request.request.method).toBe('GET');

      request.flush(user);

      expect(await result).toEqual(user);
    });
  });

  describe('createUser', () => {
    it('should send the correct creation payload', async () => {
      const payload: UserRequest = {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        password: 'StrongPassword123!',
        phone: null,
        role_id: user.role.id,
      };

      const result = firstValueFrom(service.createUser(payload));

      const request = httpTesting.expectOne(apiUrl);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(payload);

      request.flush(user, {
        status: 201,
        statusText: 'Created',
      });

      expect(await result).toEqual(user);
    });
  });

  describe('updateUser', () => {
    it('should send only the provided update fields', async () => {
      const payload: UserEditRequest = {
        first_name: 'Updated',
      };

      const updatedUser: User = {
        ...user,
        first_name: 'Updated',
      };

      const result = firstValueFrom(service.updateUser(user.id, payload));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual(payload);

      request.flush(updatedUser);

      expect(await result).toEqual(updatedUser);
    });

    it('should preserve null when clearing a phone number', async () => {
      const result = firstValueFrom(service.updateUser(user.id, { phone: null }));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ phone: null });

      request.flush({ ...user, phone: null });

      expect((await result).phone).toBeNull();
    });
  });

  describe('updateUserStatus', () => {
    it.each([true, false])('should update user status to %s', async (isActive) => {
      const updatedUser: User = {
        ...user,
        is_active: isActive,
      };

      const result = firstValueFrom(service.updateUserStatus(user.id, isActive));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}/status`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({
        is_active: isActive,
      });

      request.flush(updatedUser);

      expect(await result).toEqual(updatedUser);
    });
  });

  describe('changeUserRole', () => {
    it('should send the correct role ID', async () => {
      const updatedUser: User = {
        ...user,
        role: {
          id: 'role-2',
          name: 'Manager',
          description: 'Manager role',
          level: 50,
          permissions: [],
        },
      };

      const result = firstValueFrom(service.changeUserRole(user.id, updatedUser.role.id));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}/role`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({
        role_id: 'role-2',
      });

      request.flush(updatedUser);

      expect(await result).toEqual(updatedUser);
    });
  });

  describe('deleteUser', () => {
    it('should delete a user and handle a 204 response', async () => {
      const result = firstValueFrom(service.deleteUser(user.id));

      const request = httpTesting.expectOne(`${apiUrl}/${user.id}`);

      expect(request.request.method).toBe('DELETE');
      expect(request.request.body).toBeNull();

      request.flush(null, {
        status: 204,
        statusText: 'No Content',
      });

      expect(await result).toBeNull();
    });
  });
});
