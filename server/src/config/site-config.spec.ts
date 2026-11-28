import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serverSiteConfigSchema } from './site-config.schema';

const SITES = join(__dirname, '..', '..', '..', 'client', 'sites');
const read = (site: string): Record<string, any> =>
  JSON.parse(readFileSync(join(SITES, site, 'config.json'), 'utf8'));

const issuesOf = (cfg: unknown) => {
  const r = serverSiteConfigSchema.safeParse(cfg);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('server site config schema', () => {
  it.each(readdirSync(SITES))('accepts sites/%s', (site) => {
    expect(issuesOf(read(site))).toEqual([]);
  });

  it('converts money from major to minor units', () => {
    const cfg = serverSiteConfigSchema.parse(read('demo'));
    expect(cfg.checkout.cod?.maxOrderTotal).toBe(50_000);
    expect(cfg.shipping.delivery?.zones[0]).toMatchObject({
      id: 'beirut',
      fee: 300,
      freeOver: 7_500,
    });
  });

  it('applies defaults', () => {
    const cfg = serverSiteConfigSchema.parse(read('demo-2'));
    expect(cfg.inventory.defaultPolicy).toBe('deny');
    expect(cfg.invoices.prefix).toBe('INV');
    expect(cfg.checkout.payments.onlineHoldMinutes).toBe(30);
  });

  describe('rejects', () => {
    const broken = (mutate: (c: Record<string, any>) => void) => {
      const c = read('demo');
      mutate(c);
      return issuesOf(c);
    };

    it('transfer without instructions', () => {
      expect(broken((c) => delete c.checkout.payments.transfer)).toContain(
        'checkout.payments.transfer',
      );
    });
    it('cod without cod settings', () => {
      expect(broken((c) => delete c.checkout.cod)).toContain('checkout.cod');
    });
    it('no shipping method', () => {
      expect(broken((c) => (c.shipping = {}))).toContain('shipping');
    });
    it('duplicate zone ids', () => {
      expect(
        broken((c) => (c.shipping.delivery.zones[1].id = 'beirut')),
      ).toContain('shipping.delivery.zones.1.id');
    });
    it('more than 2 decimals', () => {
      expect(
        broken((c) => (c.shipping.delivery.zones[0].fee = 3.555)),
      ).toContain('shipping.delivery.zones.0.fee');
    });
    it('an unknown payment method', () => {
      expect(broken((c) => c.checkout.payments.methods.push('card'))).toContain(
        'checkout.payments.methods.2',
      );
    });
    it('an invalid timezone', () => {
      expect(broken((c) => (c.business.timezone = 'Beirut/Lebanon'))).toContain(
        'business.timezone',
      );
    });
  });
});
