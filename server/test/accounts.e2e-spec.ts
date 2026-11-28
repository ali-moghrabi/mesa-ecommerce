import * as bcrypt from 'bcrypt';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent';
import { currentStep, totpAt } from 'lib/security/totp';
import { baseEnv, boot, until, type Booted } from './helpers';

/**
 * M2: accounts, 2FA, the role → permission matrix (SPEC §12.1) and audited settings.
 * Everything runs against the real app on an in-memory replica set.
 */
describe('Accounts, team permissions and settings (e2e)', () => {
  let replSet: MongoMemoryReplSet;
  let t: Booted;
  const http = () => t.app.getHttpServer();
  const PASSWORD = 'Cedar-Linen-Kiln-2026';

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    t = await boot({
      ...baseEnv,
      MONGODB_URI: replSet.getUri('mesa_accounts'),
    });
  });

  afterAll(async () => {
    await t?.app.close();
    await replSet?.stop();
  });

  afterEach(() => {
    delete process.env.MFA_REQUIRED_ROLES;
  });

  /** Signs in and returns a cookie-keeping agent. */
  async function signIn(identifier: string, password = PASSWORD) {
    const agent = request.agent(http());
    const res = await agent
      .post('/api/v1/auth/login')
      .send({ identifier, password })
      .expect(201);
    return { agent, body: res.body as { twoFactor?: { challenge: string } } };
  }

  async function createUser(role: string, name: string) {
    await t.model('User').create({
      firstName: name,
      lastName: 'Test',
      username: `${name.toLowerCase()}-user`,
      email: `${name.toLowerCase()}@shop.test`,
      password: await bcrypt.hash(PASSWORD, 4),
      role,
      isEmailVerified: true,
    });
    return `${name.toLowerCase()}@shop.test`;
  }

  describe('customer account', () => {
    const email = 'rania@shop.test';

    it('registers, verifies the email, signs in, refreshes and signs out', async () => {
      await request(http())
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Rania',
          lastName: 'Haddad',
          username: 'rania.h',
          email,
          password: PASSWORD,
        })
        .expect(201);

      // The verification email goes out after the response (fire-and-forget).
      const sent = await until(() => t.mail.find((m) => m.to === email));
      const token = /verify-email\?token=([\w-]+)/.exec(sent.text)?.[1];
      expect(token).toBeTruthy();

      await request(http())
        .get('/api/v1/email-verification')
        .query({ token })
        .expect(200)
        .expect((r) => expect(r.body.status).toBe('pending'));
      await request(http())
        .post('/api/v1/email-verification/confirm')
        .send({ token })
        .expect(200)
        .expect((r) => expect(r.body.status).toBe('verified'));

      const { agent } = await signIn(email);
      const status = await agent.get('/api/v1/auth/status').expect(200);
      expect(status.body).toMatchObject({
        email,
        role: 'customer',
        isEmailVerified: true,
      });
      expect(status.body.password).toBeUndefined();

      await agent.post('/api/v1/auth/refresh').expect(200);
      await agent.get('/api/v1/auth/status').expect(200);

      await agent.post('/api/v1/auth/logout').expect(200);
      await agent.get('/api/v1/auth/status').expect(401);
    });

    it('rejects a wrong password without saying which part was wrong', async () => {
      const res = await request(http())
        .post('/api/v1/auth/login')
        .send({ identifier: email, password: 'not-the-password' });
      expect(res.status).toBe(401);
      expect(JSON.stringify(res.body)).not.toMatch(/email|username/i);
    });

    it('turns on two-step sign-in, then needs a code to sign in', async () => {
      const { agent } = await signIn(email);
      const setup = await agent
        .post('/api/v1/account/2fa/setup')
        .send({})
        .expect(200);
      const secret = setup.body.secret as string;
      await agent
        .post('/api/v1/account/2fa/enable')
        .send({ code: totpAt(secret, currentStep()) })
        .expect(200)
        .expect((r) => expect(r.body.recoveryCodes).toHaveLength(10));
      await agent.post('/api/v1/auth/logout').expect(200);

      const second = await signIn(email);
      expect(second.body.twoFactor?.challenge).toBeTruthy();
      await second.agent.get('/api/v1/auth/status').expect(401);

      await second.agent
        .post('/api/v1/auth/2fa/verify')
        .send({ challenge: second.body.twoFactor!.challenge, code: '000000' })
        .expect(400);
      // Next time step: the enable code can't be replayed.
      await second.agent
        .post('/api/v1/auth/2fa/verify')
        .send({
          challenge: second.body.twoFactor!.challenge,
          code: totpAt(secret, currentStep() + 1),
        })
        .expect(200);
      await second.agent
        .get('/api/v1/auth/status')
        .expect(200)
        .expect((r) => expect(r.body.mfaEnabled).toBe(true));
    });
  });

  describe('role → permission matrix', () => {
    const agents: Record<string, TestAgent> = {};
    const ROLES = ['customer', 'staff', 'manager', 'admin'] as const;

    beforeAll(async () => {
      process.env.MFA_REQUIRED_ROLES = 'none';
      for (const role of ROLES) {
        const email = await createUser(role, `Matrix${role}`);
        agents[role] = (await signIn(email)).agent;
      }
    });

    // One admin route per permission that exists in M2. 403 = denied, anything else = allowed.
    const ROUTES: [string, 'get' | 'post', string, string[]][] = [
      ['users:manage', 'get', '/api/v1/admin/team', ['admin']],
      [
        'settings:manage',
        'get',
        '/api/v1/admin/settings/exchange-rate',
        ['admin'],
      ],
      [
        'catalog:manage',
        'post',
        '/api/v1/admin/media/images',
        ['manager', 'admin'],
      ],
    ];

    it.each(ROUTES)('%s (%s %s)', async (_perm, method, url, allowed) => {
      process.env.MFA_REQUIRED_ROLES = 'none';
      for (const role of ROLES) {
        const res = await agents[role][method](url);
        if (allowed.includes(role))
          expect([role, res.status]).not.toEqual([role, 403]);
        else expect([role, res.status]).toEqual([role, 403]);
      }
      await request(http())[method](url).expect(401);
    });

    it('team roles must turn on 2FA before using the admin API', async () => {
      process.env.MFA_REQUIRED_ROLES = 'staff,manager,admin';
      const res = await agents.admin.get('/api/v1/admin/team').expect(403);
      expect(res.body.code).toBe('MFA_SETUP_REQUIRED');
    });
  });

  describe('address book', () => {
    let shopper: TestAgent;
    const base = {
      recipient: 'Rania Haddad',
      phone: '03 123 456',
      zoneId: 'beirut',
      street: 'Armenia Street',
      building: 'Building 12',
    };

    beforeAll(async () => {
      shopper = (await signIn(await createUser('customer', 'Addresses'))).agent;
    });

    it('adds addresses, keeps exactly one default and normalizes the phone', async () => {
      const first = await shopper
        .post('/api/v1/account/addresses')
        .send({ ...base, label: 'Home' })
        .expect(201);
      expect(first.body).toHaveLength(1);
      expect(first.body[0]).toMatchObject({
        isDefault: true,
        phone: '+9613123456',
        zoneName: 'Beirut',
      });

      const second = await shopper
        .post('/api/v1/account/addresses')
        .send({
          ...base,
          label: 'Office',
          zoneId: 'mount-lebanon',
          isDefault: true,
        })
        .expect(201);
      expect(
        second.body.filter((a: { isDefault: boolean }) => a.isDefault),
      ).toHaveLength(1);
      expect(second.body[0]).toMatchObject({
        label: 'Office',
        isDefault: true,
      });

      // Deleting the default promotes the other one.
      const left = await shopper
        .delete(`/api/v1/account/addresses/${second.body[0].id}`)
        .expect(200);
      expect(left.body).toEqual([
        expect.objectContaining({ label: 'Home', isDefault: true }),
      ]);
    });

    it('rejects unknown zones and non-Google-Maps links', async () => {
      await shopper
        .post('/api/v1/account/addresses')
        .send({ ...base, zoneId: 'narnia' })
        .expect(400)
        .expect((r) => expect(r.body.errors.zoneId).toBeTruthy());
      await shopper
        .post('/api/v1/account/addresses')
        .send({ ...base, mapsUrl: 'https://evil.example/maps' })
        .expect(400);
    });

    it('caps the book at 10', async () => {
      const current = (await shopper.get('/api/v1/account/addresses')).body
        .length;
      for (let i = current; i < 10; i++)
        await shopper.post('/api/v1/account/addresses').send(base).expect(201);
      await shopper.post('/api/v1/account/addresses').send(base).expect(409);
    });

    it("cannot touch someone else's address", async () => {
      const mine = (await shopper.get('/api/v1/account/addresses')).body[0].id;
      const other = (await signIn(await createUser('customer', 'Snoop'))).agent;
      await other
        .patch(`/api/v1/account/addresses/${mine}`)
        .send(base)
        .expect(404);
      await other.delete(`/api/v1/account/addresses/${mine}`).expect(404);
      expect((await other.get('/api/v1/account/addresses')).body).toEqual([]);
      await request(http()).get('/api/v1/account/addresses').expect(401);
    });

    it('never leaks addresses through /auth/status', async () => {
      const res = await shopper.get('/api/v1/auth/status').expect(200);
      expect(res.body.addresses).toBeUndefined();
    });
  });

  describe('settings', () => {
    let admin: TestAgent;

    beforeAll(async () => {
      process.env.MFA_REQUIRED_ROLES = 'none';
      admin = (await signIn(await createUser('admin', 'Owner'))).agent;
    });

    beforeEach(() => {
      process.env.MFA_REQUIRED_ROLES = 'none';
    });

    it('serves the initial LBP rate from config.json until an admin sets one', async () => {
      await request(http())
        .get('/api/v1/settings/exchange-rate')
        .expect(200)
        .expect((r) =>
          expect(r.body).toEqual({ code: 'LBP', rate: 89500, roundTo: 1000 }),
        );
    });

    it('updates the exchange rate, writes the audit log and rejects a stale save', async () => {
      const before = await admin
        .get('/api/v1/admin/settings/exchange-rate')
        .expect(200);
      expect(before.body).toMatchObject({ isDefault: true, version: null });

      const saved = await admin
        .patch('/api/v1/admin/settings/exchange-rate')
        .send({ rate: 90000, version: before.body.version })
        .expect(200);
      expect(saved.body).toMatchObject({ rate: 90000, isDefault: false });
      expect(saved.body.history).toHaveLength(1);

      await request(http())
        .get('/api/v1/settings/exchange-rate')
        .expect((r) => expect(r.body.rate).toBe(90000));

      const log = await t
        .model('AuditLog')
        .find({ action: 'settings.exchangeRate' })
        .lean();
      expect(log).toHaveLength(1);
      expect(log[0]).toMatchObject({
        entity: 'settings',
        before: { rate: 89500 },
        after: { rate: 90000 },
        actor: { role: 'admin' },
      });

      // Saving again with the old version (someone saved in between) → 409, nothing logged.
      await admin
        .patch('/api/v1/admin/settings/exchange-rate')
        .send({ rate: 1, version: before.body.version })
        .expect(409);
      expect(
        await t
          .model('AuditLog')
          .countDocuments({ action: 'settings.exchangeRate' }),
      ).toBe(1);
    });

    it('validates the calendar and notifications', async () => {
      const cal = await admin
        .get('/api/v1/admin/settings/calendar')
        .expect(200);
      expect(cal.body.workingDays).not.toContain('sunday');

      await admin
        .patch('/api/v1/admin/settings/calendar')
        .send({
          version: cal.body.version,
          workingDays: ['monday'],
          holidays: [
            { date: '2026-12-25', label: 'Christmas' },
            { date: '2026-12-25', label: 'Again' },
          ],
        })
        .expect(400)
        .expect((r) => expect(r.body.errors['holidays.1.date']).toBeTruthy());

      await admin
        .patch('/api/v1/admin/settings/notifications')
        .send({
          orderEmailRecipients: ['Orders@Shop.test '],
          lowStockRecipients: [],
          whatsappAlerts: false,
        })
        .expect(200)
        .expect((r) =>
          expect(r.body.orderEmailRecipients).toEqual(['orders@shop.test']),
        );

      await admin
        .patch('/api/v1/admin/settings/notifications')
        .send({
          orderEmailRecipients: ['not-an-email'],
          lowStockRecipients: [],
          whatsappAlerts: true,
        })
        .expect(400);
    });
  });
});
