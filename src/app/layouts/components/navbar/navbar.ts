import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectAuthStatus, selectIsLoggingOut } from '../../../features/auth/store/auth.selectors';
import { logoutRequested } from '../../../features/auth/store/auth.actions';
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly store = inject(Store);
  readonly isLoggingOut = this.store.selectSignal(selectIsLoggingOut);
  readonly authStatus = this.store.selectSignal(selectAuthStatus);
  Logout() {
    this.store.dispatch(logoutRequested());
  }
}
