import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DOMAIN_RESTRICTION_ERROR,
  hasRequiredRole,
  resolveUserRole,
  validateCorporateEmail,
} from '../src/utils/domainValidation.ts';

test('allows valid @hbplus.fit email addresses', () => {
  const result = validateCorporateEmail('example@hbplus.fit');
  assert.equal(result.isValid, true);
  assert.equal(result.normalizedEmail, 'example@hbplus.fit');
  assert.equal(result.domain, 'hbplus.fit');
  assert.equal(result.errorMessage, null);
});

test('normalizes casing and surrounding whitespace for @hbplus.fit', () => {
  const result = validateCorporateEmail('  Jane.Doe@HBPLUS.FIT  ');
  assert.equal(result.isValid, true);
  assert.equal(result.normalizedEmail, 'jane.doe@hbplus.fit');
  assert.equal(result.domain, 'hbplus.fit');
});

test('blocks personal @gmail.com email with exact assignment error message', () => {
  const result = validateCorporateEmail('example@gmail.com');
  assert.equal(result.isValid, false);
  assert.equal(result.domain, 'gmail.com');
  assert.equal(result.errorMessage, DOMAIN_RESTRICTION_ERROR);
  assert.equal(
    result.errorMessage,
    'Access restricted. Please login using your official domain email.'
  );
});

test('blocks lookalike and subdomain spoofing attempts', () => {
  const cases = [
    'attacker@fakehbplus.fit',
    'attacker@hbplus.fit.evil.com',
    'attacker@sub.hbplus.fit',
    'attacker@hbplus.com',
    'not-an-email',
    '@hbplus.fit',
    'user@@hbplus.fit',
    'user name@hbplus.fit',
    '',
    null,
    undefined,
  ];

  for (const email of cases) {
    const result = validateCorporateEmail(email);
    assert.equal(result.isValid, false, `Expected ${String(email)} to be rejected`);
    assert.equal(result.errorMessage, DOMAIN_RESTRICTION_ERROR);
  }
});

test('resolves admin vs user roles accurately', () => {
  assert.equal(resolveUserRole('admin@hbplus.fit', ['admin@hbplus.fit']), 'admin');
  assert.equal(resolveUserRole('member@hbplus.fit', ['admin@hbplus.fit']), 'user');
  assert.equal(resolveUserRole('member@hbplus.fit', ['admin@hbplus.fit'], 'admin'), 'admin');
  assert.equal(resolveUserRole('admin@hbplus.fit', ['admin@hbplus.fit'], 'user'), 'user');
});

test('enforces RBAC role requirements on protected routes', () => {
  assert.equal(hasRequiredRole('user'), true);
  assert.equal(hasRequiredRole('user', 'user'), true);
  assert.equal(hasRequiredRole('user', 'admin'), false);
  assert.equal(hasRequiredRole('admin', 'admin'), true);
  assert.equal(hasRequiredRole('admin', 'user'), true);
  assert.equal(hasRequiredRole(null, 'user'), false);
});
