process.env.NODE_ENV = 'test';

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resetDatabase,
  assertPersistenceAvailable,
} from '../src/lib/db.ts';
import {
  createSessionToken,
  verifySessionToken,
  checkPasscodeRateLimit,
  recordFailedPasscodeAttempt,
  resetPasscodeRateLimit,
} from '../src/lib/auth.ts';
import {
  validateUserName,
  validatePasscode,
  validateMessageContent,
  validateEmojiReaction,
} from '../src/lib/validation.ts';
import {
  StorageConfigurationError,
  ValidationError,
  RateLimitError,
} from '../src/lib/errors.ts';
import { POST as verifyPost } from '../src/app/api/auth/verify/route.ts';

describe('LumaChat Phase 2: Backend & Access Gate Tests', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  describe('Storage Reliability & Production Persistence Enforcement', () => {
    test('Throws StorageConfigurationError in production when KV is not configured', () => {
      const originalEnv = process.env.NODE_ENV;
      const originalUrl = process.env.KV_REST_API_URL;
      const originalToken = process.env.KV_REST_API_TOKEN;

      try {
        process.env.NODE_ENV = 'production';
        delete process.env.KV_REST_API_URL;
        delete process.env.KV_REST_API_TOKEN;
        delete process.env.UPSTASH_REDIS_REST_URL;
        delete process.env.UPSTASH_REDIS_REST_TOKEN;

        assert.throws(
          () => assertPersistenceAvailable('testOperation'),
          (err) => err instanceof StorageConfigurationError
        );
      } finally {
        process.env.NODE_ENV = originalEnv;
        if (originalUrl) process.env.KV_REST_API_URL = originalUrl;
        if (originalToken) process.env.KV_REST_API_TOKEN = originalToken;
      }
    });

    test('Allows operations in non-production development fallback', () => {
      assert.doesNotThrow(() => assertPersistenceAvailable('devOperation'));
    });
  });

  describe('Cryptographic Authentication & Rate Limiting', () => {
    test('Signs and verifies valid session tokens', () => {
      const mockUser = {
        id: 'usr_test123',
        name: 'Alice',
        code: '1234',
        role: 'user',
        avatar: '👩‍💼',
        status: 'online',
        lastSeen: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      const token = createSessionToken(mockUser, 24);
      const payload = verifySessionToken(token);
      assert.ok(payload);
      assert.equal(payload.userId, 'usr_test123');
      assert.equal(payload.role, 'user');
    });

    test('Rejects tampered session tokens', () => {
      const mockUser = {
        id: 'usr_test123',
        name: 'Alice',
        code: '1234',
        role: 'user',
        avatar: '👩‍💼',
        status: 'online',
        lastSeen: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      const token = createSessionToken(mockUser, 24);
      const parts = token.split('.');
      const tampered = parts[0] + '.tamperedSignature';
      assert.equal(verifySessionToken(tampered), null);
    });

    test('Rate limits excessive failed passcode attempts', async () => {
      const testIp = '192.168.1.99';
      await resetPasscodeRateLimit(testIp);

      for (let i = 0; i < 5; i++) {
        await recordFailedPasscodeAttempt(testIp);
      }

      await assert.rejects(
        () => checkPasscodeRateLimit(testIp),
        (err) => err instanceof RateLimitError
      );

      await resetPasscodeRateLimit(testIp);
    });
  });

  describe('Input Validation Rules', () => {
    test('validateUserName enforces constraints', () => {
      assert.equal(validateUserName('  John Doe  '), 'John Doe');
      assert.throws(() => validateUserName(''), (err) => err instanceof ValidationError);
    });

    test('validatePasscode enforces constraints', () => {
      assert.equal(validatePasscode('@2021'), '@2021');
      assert.throws(() => validatePasscode('a'), (err) => err instanceof ValidationError);
    });

    test('validateMessageContent enforces limits', () => {
      assert.deepEqual(validateMessageContent('  Hello  ', undefined, undefined), {
        text: 'Hello',
        image: undefined,
        video: undefined,
        audio: undefined,
      });
      assert.throws(() => validateMessageContent('   ', undefined, undefined), (err) => err instanceof ValidationError);
    });

    test('validateEmojiReaction enforces valid length', () => {
      assert.equal(validateEmojiReaction('❤️'), '❤️');
      assert.throws(() => validateEmojiReaction(''), (err) => err instanceof ValidationError);
    });
  });

  describe('Beauty Website Gate Only (Chat Path Removed)', () => {
    test('POST /api/auth/verify: @1234 opens Beauty Website and sets no session cookies', async () => {
      const req = new Request('http://localhost/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '@1234' }),
      });

      const res = await verifyPost(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.isDisguise, true);

      const setCookies = res.headers.getSetCookie();
      assert.equal(setCookies.length, 0);
    });

    test('POST /api/auth/verify: @2021 returns 401 Invalid password', async () => {
      const req = new Request('http://localhost/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '@2021' }),
      });

      const res = await verifyPost(req);
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error, 'Invalid password');
    });

    test('POST /api/auth/verify: password@2021 and other passcodes return 401 Invalid password', async () => {
      for (const candidate of ['password@2021', '2021', 'ADMIN123', '7954', 'wrong_passcode']) {
        const req = new Request('http://localhost/api/auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: candidate }),
        });

        const res = await verifyPost(req);
        assert.equal(res.status, 401, `Expected 401 for "${candidate}"`);
        const data = await res.json();
        assert.equal(data.error, 'Invalid password');
      }
    });

    test('POST /api/auth/verify: Empty password returns 400', async () => {
      const req = new Request('http://localhost/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '   ' }),
      });

      const res = await verifyPost(req);
      assert.equal(res.status, 400);
    });

    test('Chat API routes are permanently deleted from the repository', () => {
      const projectRoot = process.cwd();
      const deletedRoutes = [
        'src/app/api/messages',
        'src/app/api/users',
        'src/app/api/admin',
        'src/app/api/auth/session/route.ts',
        'src/app/api/auth/logout/route.ts',
      ];
      for (const route of deletedRoutes) {
        assert.ok(!fs.existsSync(path.join(projectRoot, route)), `${route} must be deleted`);
      }
    });
  });
});
