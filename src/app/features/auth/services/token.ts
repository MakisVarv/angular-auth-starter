import { Service } from '@angular/core';

@Service()
export class Token {
  private accessToken: string | null = null;
  private sessionGeneration = 0;

  startSession(token: string): void {
    this.sessionGeneration++;
    this.setToken(token);
  }

  setToken(token: string): void {
    this.accessToken = token;
  }

  getToken(): string | null {
    return this.accessToken;
  }

  getSessionGeneration(): number {
    return this.sessionGeneration;
  }

  clearToken(): void {
    this.accessToken = null;
    this.sessionGeneration++;
  }
}
