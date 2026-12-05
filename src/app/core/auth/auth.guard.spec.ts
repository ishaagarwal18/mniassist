import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type RouterStateSnapshot } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CurrentUserService } from '../services/current-user.service';
import { appAuthGuard } from './auth.guard';

describe('appAuthGuard', () => {
  const rememberReturnUrl = vi.fn();
  let signedIn = false;

  beforeEach(() => {
    rememberReturnUrl.mockReset();
    signedIn = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CurrentUserService,
          useValue: { isAuthenticated: () => signedIn, rememberReturnUrl },
        },
      ],
    });
  });
  afterEach(() => TestBed.resetTestingModule());

  const run = (url: string) =>
    TestBed.runInInjectionContext(() => appAuthGuard({} as never, { url } as RouterStateSnapshot));

  it('lets a signed-in user through without remembering anything', () => {
    signedIn = true;
    expect(run('/channels/migrate')).toBe(true);
    expect(rememberReturnUrl).not.toHaveBeenCalled();
  });

  it('sends a visitor to sign-in and remembers where they were going', () => {
    const result = run('/channels/migrate');
    expect(TestBed.inject(Router).serializeUrl(result as never)).toBe('/login');
    expect(rememberReturnUrl).toHaveBeenCalledWith('/channels/migrate');
  });
});
