import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { configSchema } from "./schema";
import { contrast, readableOn } from "./color";

const SITES = join(__dirname, "..", "sites");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const read = (site: string): any => JSON.parse(readFileSync(join(SITES, site, "config.json"), "utf8"));

const issuesOf = (cfg: unknown) => {
  const r = configSchema.safeParse(cfg);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const broken = (mutate: (c: any) => void, site = "demo") => {
  const c = read(site);
  mutate(c);
  return issuesOf(c);
};
const paths = (issues: string[]) => issues.map((i) => i.split(":")[0]);

describe("site config schema", () => {
  it.each(readdirSync(SITES))("accepts sites/%s", (site) => {
    expect(issuesOf(read(site))).toEqual([]);
  });

  it("converts money to minor units and fills defaults", () => {
    const cfg = configSchema.parse(read("demo-2"));
    expect(cfg.checkout.cod?.maxOrderTotal).toBe(40_000);
    expect(cfg.shipping.delivery?.zones[0].fee).toBe(400);
    expect(cfg.productCard.style).toBe("overlay");
    expect(cfg.catalog.pageSize).toBe(24);
    expect(cfg.inventory.defaultPolicy).toBe("deny");
    expect(cfg.theme.shadow).toBe("none");
  });

  describe("rejects (with the path of the problem)", () => {
    it("low text contrast", () => {
      expect(paths(broken((c) => (c.theme.colors.light.text = "#D9D2C5")))).toContain("theme.colors.light.text");
    });
    it("dark mode without a dark palette", () => {
      expect(paths(broken((c) => delete c.theme.colors.dark))).toContain("theme.colors.dark");
    });
    it("an unknown font pair", () => {
      expect(paths(broken((c) => (c.theme.fonts.pair = "comic")))).toContain("theme.fonts.pair");
    });
    it("a variant that doesn't belong to the section type", () => {
      expect(paths(broken((c) => (c.pages.home.sections[0].variant = "masonry")))).toContain("pages.home.sections.0.variant");
    });
    it("duplicate section ids", () => {
      expect(paths(broken((c) => (c.pages.home.sections[1].id = "home-hero")))).toContain("pages.home.sections.1.id");
    });
    it("a fullscreen/split hero without an image", () => {
      expect(paths(broken((c) => delete c.pages.home.sections[0].props.image))).toContain("pages.home.sections.0.props.image");
    });
    it("a bad product rail source", () => {
      expect(paths(broken((c) => (c.pages.home.sections[2].props.source = "everything")))).toContain(
        "pages.home.sections.2.props.source",
      );
    });
    it("an unknown icon", () => {
      expect(paths(broken((c) => (c.pages.home.sections[1].props.items[0].icon = "rocket")))).toContain(
        "pages.home.sections.1.props.items.0.icon",
      );
    });
    it("a section whose content is missing", () => {
      expect(paths(broken((c) => delete c.content.faqs))).toContain("pages.home.sections.6.type");
    });
    it("a newsletter section with the feature off", () => {
      expect(paths(broken((c) => (c.features.newsletter = false)))).toContain("pages.home.sections.7.type");
    });
    it("a navbar link to a disabled page", () => {
      expect(paths(broken((c) => (c.pages.about.enabled = false)))).toContain("layout.navbar.links.3.href");
    });
    it("a footer link to a missing legal doc", () => {
      expect(paths(broken((c) => delete c.legal.returns))).toContain("layout.footer.columns.1.links.1.href");
    });
    it("transfer payments without instructions", () => {
      expect(paths(broken((c) => delete c.checkout.payments.transfer))).toContain("checkout.payments.transfer");
    });
    it("cod without cod settings", () => {
      expect(paths(broken((c) => delete c.checkout.cod))).toContain("checkout.cod");
    });
    it("a transfer reminder after the hold expires", () => {
      expect(paths(broken((c) => (c.checkout.payments.transfer.reminderHours = 60)))).toContain(
        "checkout.payments.transfer.reminderHours",
      );
    });
    it("no shipping method", () => {
      expect(paths(broken((c) => (c.shipping = {})))).toContain("shipping");
    });
    it("duplicate zone ids", () => {
      expect(paths(broken((c) => (c.shipping.delivery.zones[1].id = "beirut")))).toContain("shipping.delivery.zones.1.id");
    });
    it("freeOver below minimumOrder", () => {
      expect(paths(broken((c) => (c.shipping.delivery.zones[4].freeOver = 10)))).toContain("shipping.delivery.zones.4.freeOver");
    });
    it("money with more than 2 decimals", () => {
      expect(paths(broken((c) => (c.shipping.delivery.zones[0].fee = 3.555)))).toContain("shipping.delivery.zones.0.fee");
    });
    it("a charge currency without 2 decimals", () => {
      expect(paths(broken((c) => (c.currency.primary.code = "JPY")))).toContain("currency.primary.code");
    });
    it("secondary currency equal to primary", () => {
      expect(paths(broken((c) => (c.currency.secondary.code = "USD")))).toContain("currency.secondary.code");
    });
    it("whatsappOrder without a WhatsApp number", () => {
      expect(paths(broken((c) => delete c.business.whatsapp))).toContain("features.whatsappOrder");
    });
    it("unknown keys (typos)", () => {
      expect(paths(broken((c) => (c.theme.raduis = "soft")))).toContain("theme");
    });
  });
});

describe("colour helpers", () => {
  it("readableOn always reaches AA (4.5:1)", () => {
    for (const bg of ["#1F2A24", "#C2410C", "#D4FF3A", "#E9E2D3", "#777777", "#F07A3D"])
      expect(contrast(bg, readableOn(bg))).toBeGreaterThanOrEqual(4.5);
  });
});
