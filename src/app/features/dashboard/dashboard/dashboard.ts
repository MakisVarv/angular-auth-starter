import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  host: { class: 'flex-1 bg-slate-50 px-4 py-8 sm:px-6 lg:px-8' },
})
export class Dashboard {
  title = 'Dashboard';
  subTitle =
    'Welcome to the administrative area. Use the navigation to manage users, roles, and access control.';
}
