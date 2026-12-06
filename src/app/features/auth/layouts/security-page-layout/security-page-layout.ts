import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-security-page-layout',
  templateUrl: './security-page-layout.html',
  host: { class: 'flex flex-1 items-center justify-center bg-slate-50 px-4 py-10' },
})
export class SecurityPageLayout {}
