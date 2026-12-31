import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './api-error';

describe('errorMessage', () => {
  it('joins a list of validation messages', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: { message: ['email must be an email', 'password is too short'] },
    });
    expect(errorMessage(err)).toBe('email must be an email; password is too short');
  });

  it('uses a single message from the API', () => {
    const err = new HttpErrorResponse({
      status: 401,
      error: { message: 'Invalid email or password' },
    });
    expect(errorMessage(err)).toBe('Invalid email or password');
  });

  it('explains a network failure', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach');
  });

  it('falls back to a general message', () => {
    expect(errorMessage(new Error('boom'))).toBe(
      'Something went wrong. Please try again.',
    );
  });
});