import { expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import Ledger from "@/app/admin/sdj-prizes/page";
import { PrizeLedgerView } from "@/app/admin/sdj-prizes/prize-ledger-view";

const manager = vi.hoisted(() => ({ allowed: false, sql: vi.fn() }));
vi.mock("@/lib/sdj-manager", () => ({
  canViewSdjPrizes: async () => manager.allowed,
}));
vi.mock("@/lib/db", () => ({ database: () => manager.sql }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/image", () => ({ default: () => null }));

it("송원제 지급대장은 권한·당첨을 재확인하고 중복 지급과 미당첨 지급을 막는다", async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile("db/003_collections.sql", "utf8"));
    await db.exec(await readFile("db/018_sdj_qr_reward.sql", "utf8"));
    await db.exec(
      "CREATE TABLE goods_unlocks(account_id uuid REFERENCES collection_accounts, goods_id text)",
    );
    await db.exec(await readFile("db/019_sdj_prize_cards.sql", "utf8"));
    manager.sql.mockImplementation(
      async (parts: TemplateStringsArray, ...values: unknown[]) => {
        const sql = parts.reduce(
          (text, part, i) => text + (i ? "$" + i : "") + part,
          "",
        );
        return (await db.query(sql, values)).rows;
      },
    );
    const page = async (status = "all") =>
      (await Ledger({ searchParams: Promise.resolve({ status }) }))
        .props as Parameters<typeof PrizeLedgerView>[0];
    const view = async (status: string) =>
      renderToStaticMarkup(createElement(PrizeLedgerView, await page(status)));
    await expect(page()).rejects.toThrow(/404/);
    manager.allowed = true;
    await db.exec("UPDATE sdj_prize_cards SET issued_at=now() WHERE number=29");
    const { pay, rows } = await page();
    expect(rows).toHaveLength(29);
    expect(rows[0].number).toBe(29);
    const pending = await view("pending");
    expect(pending).toContain("100,000원");
    expect(pending).toContain("SDJGH-29 지급 완료로 표시");
    expect(pending).not.toContain("SDJGH-28");
    const send = (number: number) => {
      const form = new FormData();
      form.set("number", String(number));
      return pay(form);
    };
    manager.allowed = false;
    await expect(send(29)).rejects.toThrow(/404/);
    manager.allowed = true;
    await expect(send(30)).rejects.toThrow("번호");
    await send(28);
    expect((await page()).rows.every((row) => !row.paid_at)).toBe(true);
    await send(29);
    const paid = (await page()).rows.filter((row) => row.paid_at);
    expect(paid).toHaveLength(1);
    expect(paid[0]).toMatchObject({ number: 29, vouchers: 5 });
    await send(29);
    expect((await page()).rows.filter((row) => row.paid_at)).toEqual(paid);
    expect(await view("pending")).toContain("지급을 기다리는 카드가 없어요.");
    expect(await view("paid")).toContain("SDJGH-29");
    expect(await view("available")).not.toContain("SDJGH-29");
  } finally {
    await db.close();
  }
}, 60000);
