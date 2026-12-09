import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signToken, requireAdmin, AuthRequest } from '../server/middleware/auth';
import { onRequest as edgeOnRequest } from '../functions/api/[[path]]';

describe('Guest Mode Authentication & Access Control Tests', () => {
  it('Signs JWT token with isGuest flag preserved', () => {
    const guestUser = {
      id: 'guest-123e4567-e89b-12d3-a456-426614174000',
      name: 'Guest Aspirant',
      email: 'guest_12345678@guest.abhimocktest.com',
      role: 'USER',
      isGuest: true,
    };

    const token = signToken(guestUser);
    assert.ok(typeof token === 'string' && token.length > 20);

    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    assert.strictEqual(payload.id, guestUser.id);
    assert.strictEqual(payload.name, guestUser.name);
    assert.strictEqual(payload.email, guestUser.email);
    assert.strictEqual(payload.role, 'USER');
    assert.strictEqual(payload.isGuest, true);
  });

  it('Strictly denies admin access to guests even if role claim is tampered', () => {
    // Simulated request from a guest user
    const req = {
      user: {
        id: 'guest-999',
        name: 'Malicious Guest',
        email: 'guest_attack@guest.abhimocktest.com',
        role: 'ADMIN', // Tampered role attempt
        isGuest: true,  // Still flagged as guest
      },
    } as unknown as AuthRequest;

    let statusCode = 200;
    let responseBody: { error?: { code?: string } } | null = null;
    let nextCalled = false;

    const res = {
      status: (code: number) => {
        statusCode = code;
        return {
          json: (body: { error?: { code?: string } }) => {
            responseBody = body;
          },
        };
      },
    } as unknown as import('express').Response;

    const next = () => {
      nextCalled = true;
    };

    requireAdmin(req, res, next);

    assert.strictEqual(nextCalled, false, 'requireAdmin must NOT call next() for guest users.');
    assert.strictEqual(statusCode, 403, 'requireAdmin must return HTTP 403 Forbidden.');
    assert.strictEqual(responseBody?.error?.code, 'FORBIDDEN');
  });

  it('Allows normal verified non-guest ADMIN access through requireAdmin', () => {
    const req = {
      user: {
        id: 'admin-1',
        name: 'System Administrator',
        email: 'admin@abhimocktest.com',
        role: 'ADMIN',
        isGuest: false,
      },
    } as unknown as AuthRequest;

    let nextCalled = false;
    const res = {} as unknown as import('express').Response;
    const next = () => {
      nextCalled = true;
    };

    requireAdmin(req, res, next);
    assert.strictEqual(nextCalled, true, 'requireAdmin must allow verified administrator.');
  });

  // Rewritten (audit Tests F-02): the previous version regex-matched a
  // guest email string constructed inside the test itself. This version
  // drives the REAL edge guest-session handler and checks the user it
  // actually issues.
  it('edge guest-session issues a guest user whose email matches the guest address format', async () => {
    const request = new Request('https://mock-test-abhi.pages.dev/api/auth/guest-session', {
      method: 'POST',
    });
    const response = await edgeOnRequest({ request, env: {} });
    assert.strictEqual(response.status, 201);

    const body = await response.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.user, 'guest-session must return a user');
    assert.match(
      body.user.email,
      /^guest_[a-z0-9]+@guest\.abhimocktest\.com$/,
      'issued guest email must follow the guest address format'
    );
    assert.strictEqual(body.user.isGuest, true, 'issued user must be flagged as guest');
    assert.strictEqual(body.user.role, 'USER', 'issued guest must not receive an elevated role');

    const setCookie = response.headers.get('set-cookie') || '';
    assert.ok(setCookie.startsWith('token='), 'guest-session must set the session cookie');
  });
});
