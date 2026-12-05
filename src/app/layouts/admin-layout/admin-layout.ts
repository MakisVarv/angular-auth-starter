import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../components/sidebar/sidebar';

@Component({
  imports: [RouterOutlet, Sidebar],
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.html',
  host: {
    class: 'flex flex-1 min-w-0',
  },
})
export class AdminLayout {}
