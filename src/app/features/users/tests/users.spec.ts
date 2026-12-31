import { Dialog } from '@angular/cdk/dialog';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { of, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Users } from '../pages/users/users';
import { UsersService } from '../services/users';
import { UsersResponse } from '../types';
import { RolesService } from '../../../shared/services/roles';
import { User } from '../../../shared/models/types';

describe('Users listing', () => {
  let fixture: ComponentFixture<Users>;
  let component: Users;

  const getUsers = vi.fn<UsersService['getUsers']>();

  function createResponse(id: string): UsersResponse {
    const user: User = {
      id,
      first_name: 'Test',
      last_name: 'User',
      email: `${id}@example.com`,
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

    return {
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
  }

  beforeEach(async () => {
    getUsers.mockReset();

    await TestBed.configureTestingModule({
      imports: [Users],
      providers: [
        {
          provide: UsersService,
          useValue: { getUsers },
        },
        {
          provide: RolesService,
          useValue: {
            getRoles: () => of([]),
          },
        },
        {
          provide: Store,
          useValue: {
            selectSignal: () => signal(null),
          },
        },
        {
          provide: Dialog,
          useValue: {},
        },
        {
          provide: Router,
          useValue: {},
        },
      ],
    })
      .overrideComponent(Users, {
        set: {
          template: '',
          imports: [],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Users);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  it('should cancel a previous request when a newer search begins', () => {
    const firstRequest = new Subject<UsersResponse>();
    const secondRequest = new Subject<UsersResponse>();

    getUsers.mockReturnValueOnce(firstRequest).mockReturnValueOnce(secondRequest);

    fixture.detectChanges();

    expect(firstRequest.observed).toBe(true);

    vi.useFakeTimers();

    component.searchControl.setValue('new search');

    vi.advanceTimersByTime(300);

    expect(getUsers).toHaveBeenCalledTimes(2);
    expect(getUsers).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'new search',
      }),
    );

    expect(firstRequest.observed).toBe(false);
    expect(secondRequest.observed).toBe(true);

    const latestResponse = createResponse('latest-user');

    secondRequest.next(latestResponse);
    secondRequest.complete();

    // Simulate an outdated response.
    firstRequest.next(createResponse('outdated-user'));
    firstRequest.complete();

    expect(component.users()).toEqual(latestResponse.items);
  });

  it('should continue accepting requests after a failed request', () => {
    const firstRequest = new Subject<UsersResponse>();
    const secondRequest = new Subject<UsersResponse>();

    getUsers.mockReturnValueOnce(firstRequest).mockReturnValueOnce(secondRequest);

    fixture.detectChanges();

    firstRequest.error(new Error('Request failed'));

    expect(component.error()).toBe('Could not fetch users');
    expect(component.isLoading()).toBe(false);

    component.loadUsers();

    expect(getUsers).toHaveBeenCalledTimes(2);
    expect(component.error()).toBeNull();
    expect(component.isLoading()).toBe(true);

    const response = createResponse('recovered-user');

    secondRequest.next(response);
    secondRequest.complete();

    expect(component.users()).toEqual(response.items);
    expect(component.error()).toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  it('should remain loading while a replacement request is pending', () => {
    const firstRequest = new Subject<UsersResponse>();
    const secondRequest = new Subject<UsersResponse>();

    getUsers.mockReturnValueOnce(firstRequest).mockReturnValueOnce(secondRequest);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    component.loadUsers();

    expect(firstRequest.observed).toBe(false);
    expect(component.isLoading()).toBe(true);

    secondRequest.next(createResponse('latest-user'));
    secondRequest.complete();

    expect(component.isLoading()).toBe(false);
  });
});
