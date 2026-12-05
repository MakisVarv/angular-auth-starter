import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-auth-layout',
  templateUrl: './auth-layout.html',
  host: { class: 'flex min-h-screen items-center justify-center bg-slate-50 px-4' },
})
export class AuthLayout {}
