import { HttpErrorResponse } from '@angular/common/http';
import { readApiError, readError } from '../util/api-error';
import { errorFor } from './api-feedback';
import {
  isRawHttpText,
  isRuntimeFault,
  plainServerMessage,
  statusExplanation,
} from './plain-errors';

const abp = (status: number, error: Record<string, unknown>) =>
  new HttpErrorResponse({ status, error: { error } });

describe('plain error wording', () => {
  it('replaces ABP stock sentences', () => {
    expect(plainServerMessage('Authorization failed! Given policy has not granted.')).toContain(
      'Ask your workspace administrator',
    );
    expect(plainServerMessage('An internal error occurred during your request!')).toContain(
      'Try again in a minute',
    );
    expect(plainServerMessage('This GSTIN is already used.')).toBe('This GSTIN is already used.');
  });

  it('explains statuses the server gave no words for', () => {
    expect(statusExplanation(413).title).toBe('File too large');
    expect(statusExplanation(429).title).toBe('Too many tries');
    expect(statusExplanation(504).title).toBe('Took too long');
  });

  it('never shows the browser’s raw HTTP text', () => {
    const raw = new HttpErrorResponse({ status: 500, url: 'https://api/x' });
    expect(isRawHttpText(raw.message)).toBe(true);
    expect(readApiError(raw)).not.toContain('Http failure');
    expect(readApiError(raw)).toContain('Try again in a minute');
  });

  it('keeps field messages but drops the "request is not valid" headline', () => {
    const e = errorFor(
      abp(400, {
        message: 'Your request is not valid!',
        validationErrors: [{ message: 'GSTIN must be 15 characters.' }],
      }),
    );
    expect(e.content).toBe('• GSTIN must be 15 characters.');
  });

  it('points a plan refusal at Billing', () => {
    const e = errorFor(
      abp(403, {
        code: 'AutoReach:PlanFeatureNotIncluded',
        message: 'Flows are not in your plan.',
      }),
    );
    expect(e.title).toBe('Not in your plan');
    expect(e.content).toContain('Open Billing');
  });

  it('hides stack traces sent as details', () => {
    const e = errorFor(
      abp(500, { message: 'Saving failed.', details: 'System.Exception: boom\n   at X.Y()' }),
    );
    expect(e.content).toBe('Saving failed.');
  });
});

describe('isRuntimeFault', () => {
  it.each([
    "Cannot read properties of undefined (reading 'map')",
    'list.map is not a function',
    'newCollection[Symbol.iterator] is not a function',
    'x is not iterable',
    'foo is not defined',
    'TypeError: Failed to fetch something',
    'Unexpected token < in JSON at position 0',
  ])('treats a browser exception as not for people: %s', (text) => {
    expect(isRuntimeFault(text)).toBe(true);
  });

  it.each([
    'The mail server could not be found.',
    'Enter a valid email address.',
    'This record no longer exists.',
  ])('leaves a sentence meant for people alone: %s', (text) => {
    expect(isRuntimeFault(text)).toBe(false);
  });
});

describe('readApiError with a browser exception', () => {
  it('uses the caller\u2019s wording, not the exception text', () => {
    const exception = new TypeError("Cannot read properties of undefined (reading 'map')");
    expect(readApiError(exception, 'This customer could not be loaded.')).toBe(
      'This customer could not be loaded.',
    );
  });

  it('has a plain default when the caller gives none', () => {
    expect(readApiError(new Error('x.map is not a function'))).toBe(
      'We couldn’t finish that. Try again. If it keeps happening, contact support.',
    );
  });
});

describe('the server fault wording', () => {
  it('says what happened, what to try and what to tell us', () => {
    const { title, content } = statusExplanation(500);
    expect(title).toBe('Something went wrong on our side');
    expect(content).toContain('Try again in a minute');
    expect(content).toContain('mention the time it happened');
    expect(content).not.toContain('not saved');
  });
});

describe('readError', () => {
  it('keeps a sentence our own code threw on purpose', () => {
    expect(readError(new Error('That name is already taken.'), 'Could not save.')).toBe(
      'That name is already taken.',
    );
  });

  it('never shows a browser exception', () => {
    expect(
      readError(
        new TypeError("Cannot read properties of undefined (reading 'id')"),
        'Could not save.',
      ),
    ).toBe('Could not save.');
  });

  it('explains a failed request with the server message, or its status', () => {
    const withMessage = new HttpErrorResponse({
      status: 400,
      error: { error: { message: 'Enter a valid GSTIN.' } },
    });
    expect(readError(withMessage, 'Could not save.')).toBe('Enter a valid GSTIN.');
    expect(readError(new HttpErrorResponse({ status: 0 }), 'Could not save.')).toContain(
      'internet connection',
    );
  });
});
