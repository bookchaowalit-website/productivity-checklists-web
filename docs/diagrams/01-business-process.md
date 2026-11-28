# 01 — Business process (As-Is / To-Be)

productivity-checklists-web (Preflight desk) คือชั้นวาง checklist แบบอ่านอย่างเดียว 3 ชุดจากไฟล์ MDX (launch, content, interview) ผู้ใช้เปิดแต่ละชุด ติ๊กรายการ และความคืบหน้าถูกเก็บใน `localStorage` ของเบราว์เซอร์ต่อ checklist มี `/api/mcp` อ่านข้อมูลชุดเดียวกัน ไม่มีบัญชีหรือการซิงก์

Last reviewed: 2026-11-28 · commit `969b5df`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  BUILD["build: content/checklists/*.mdx (3 files, kebab-case slugs only)"] --> LIST["lib/mdx: gray-matter, buildChecklist, sort by priority high first"]
  V["Visitor opens /"] --> LIST
  LIST --> HOME["home list: check counts, search titles, categories, descriptions, checks"]
  HOME --> PAGE["/checklists/slug (dynamicParams false, unknown slug = 404)"]
  OLD["/checklists"] -->|"308"| HOME
  PAGE --> RUN["ChecklistRunner: server renders empty run"]
  RUN --> RESTORE["effect: read localStorage checklist-progress-v2-slug"]
  RESTORE --> MATCH{"anything stored, and does it parse as boolean rows matching phase sizes?"}
  MATCH -->|"parsed but wrong shape"| DROP["removeItem, start fresh"]
  MATCH -->|"nothing stored or unreadable JSON"| USE
  MATCH -->|"valid"| TICKS["restore ticks"]
  DROP --> USE["tick checks, meter shows 100% only when all clear"]
  TICKS --> USE
  USE --> WRITE["effect: setItem on every change"]
  WRITE -->|"storage blocked or full"| MEM["run works in memory"]
  USE --> RESET["Reset run: clears ticks, Undo toast, 8 s unless hovered or in use"]
  MCP["POST /api/mcp"] --> RPC["respondToMcpRequest: initialize, ping, tools/list, tools/call"]
  RPC --> T["list_checklists, get_checklist (slug), search_checklists over the same MDX"]
  T -->|"unsafe or unknown slug"| TE["tool error"]
```

Sources: `lib/mdx.ts`, `lib/checklist.ts`, `app/page.tsx`, `app/checklists/[slug]/page.tsx`, `components/checklist-ui.tsx`, `next.config.ts`, `lib/mcp.ts`, `app/api/mcp/route.ts`, `lib/sentry.ts`, `PRODUCT.md`

ข้อเท็จจริงจากโค้ด:

- เนื้อหาเปลี่ยนได้ด้วย commit เท่านั้น ไม่มีการสร้าง/แก้ไข/ทำซ้ำ checklist ในแอป และไม่มีลิงก์แชร์
- ความคืบหน้าผูกกับขนาดของแต่ละ phase; แก้ข้อความรายการโดยจำนวนไม่เปลี่ยนจะยังคงเครื่องหมายติ๊กเดิม (รู้อยู่แล้วใน `docs/UPGRADE-PLAN.md`)
- Vercel Git link ของโปรเจกต์ `bookchaowalit-checklists-frontend` ชี้ repo นี้ branch production `main` (ตรวจผ่าน Vercel API 2026-11-28) push ไป main จึง deploy; production = `969b5df` ส่วน main HEAD `b392fc5` ล้ำหน้าเฉพาะ commit ใน `docs/`
- ความคืบหน้าไม่ออกจากเบราว์เซอร์ ยกเว้นรายงาน error ไป Sentry เมื่อมี `NEXT_PUBLIC_SENTRY_DSN` (`beforeSend` ลบ request, user, breadcrumbs, extra, ตัด query/hash ใน URL และข้อความ error, ไม่ส่ง performance transaction) ตั้งบน Vercel จริงหรือไม่ [ต้องยืนยัน]

## To-Be (docs/UPGRADE-PLAN.md และ PRODUCT.md)

```mermaid
flowchart LR
  BUILD["content/checklists/*.mdx"] --> LIST["lib/mdx"]
  V["Visitor opens /"] --> LIST
  LIST --> HOME["home list: search and pick a checklist (unchanged)"]
  HOME --> PAGE["/checklists/slug renders the MDX body text too (P1)"]
  PAGE --> RUN["ChecklistRunner"]
  RUN --> KEY["progress keyed by item text or hash (P2)"]
  RUN --> EXPORT["export or print a completed run; share via URL hash (P2)"]
  SITE["canonical domain confirmed, NEXT_PUBLIC_SITE_URL set (P1)"] -.-> PAGE
  PUSH["push to main"] --> DEPLOY["Vercel Git deploy (owner action D9 done, verified 2026-11-28)"]
```

Sources: `docs/UPGRADE-PLAN.md` §Backlog, `PRODUCT.md` §Live URL and deploy state

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | หน้า checklist แสดงเฉพาะ frontmatter/items ไม่แสดงเนื้อ MDX (`next-mdx-remote` ติดตั้งแต่ไม่ได้ใช้) → แสดงเนื้อ MDX ให้ผู้ใช้เห็น (ผลที่ต้องได้; จะใช้หรือถอด `next-mdx-remote` เป็นเรื่องวิธีทำ) | todo | claude | `docs/UPGRADE-PLAN.md` §Backlog P1 |
| G2 | ยังไม่ยืนยัน canonical domain; โค้ดใช้ค่าเริ่มต้น `https://checklists.bookchaowalit.com` เมื่อไม่มี `NEXT_PUBLIC_SITE_URL` ส่วนค่าบน Vercel ไม่ทราบ → ยืนยันโดเมนและตั้งค่า | decide | owner | `docs/UPGRADE-PLAN.md` §Backlog P1 [ต้องยืนยัน] |
| G3 | ความคืบหน้ากู้คืนเมื่อขนาด section ตรงกันเท่านั้น (แก้ข้อความแล้วติ๊กเดิมยังอยู่) → คีย์ตามข้อความหรือ hash ของรายการ | todo | claude | `docs/UPGRADE-PLAN.md` §Backlog P2 |
| G4 | ไม่มี export/print หรือแชร์ผลการรัน → export/print และแชร์ผ่าน URL hash | todo | claude | `docs/UPGRADE-PLAN.md` §Backlog P2 |
| G5 | push ไป main ไม่ deploy (Vercel Git link ชี้ repo เก่า ตาม PRODUCT.md 2026-10-23) → push = deploy | done | owner | `PRODUCT.md` §Live URL and deploy state, owner action D9; Vercel API 2026-11-28: project `bookchaowalit-checklists-frontend` Git link → `bookchaowalit-website/productivity-checklists-web`, production branch `main` |

## Open questions

- `lib/site.ts` ใช้ `NEXT_PUBLIC_SITE_URL` ค่าใดบน production (G2)
