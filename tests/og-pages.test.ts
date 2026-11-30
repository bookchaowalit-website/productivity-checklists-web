import { describe, expect, it } from "vitest";
import { getAllChecklists } from "@/lib/mdx";
import { SITE_URL } from "@/lib/site";
import { socialCard } from "@/lib/social-card";

// SITE_URL can come from NEXT_PUBLIC_SITE_URL, so expect what the helper gives for that origin
// (the image card on the https production default; og.test.ts pins the helper itself).
const CARD = socialCard(String(SITE_URL));
import { generateMetadata } from "../app/checklists/[slug]/page";

describe("checklist pages share their own card", () => {
  it("keeps the card image on every checklist page, whose openGraph replaces the root one", async () => {
    const checklists = await getAllChecklists();
    expect(checklists.length).toBeGreaterThan(0);
    for (const checklist of checklists) {
      const meta = await generateMetadata({ params: Promise.resolve({ slug: checklist.slug }) });
      expect(meta.openGraph).toMatchObject({ url: `/checklists/${checklist.slug}`, title: checklist.title, ...CARD.openGraph });
      expect(meta.twitter).toMatchObject({ creator: "@bookchaowalit", ...CARD.twitter });
      expect(meta.twitter).not.toHaveProperty("title");
    }
  });
});
