import { afterEach, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";

const transport = vi.hoisted(() => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("@neondatabase/serverless", () => ({
  neon: () => ({
    query: (text: string) => ({
      text,
      then: (
        resolve: (value: unknown) => unknown,
        reject: (reason: unknown) => unknown,
      ) => transport.query(text).then(resolve, reject),
    }),
    transaction: (queries: { text: string }[]) =>
      transport.transaction(queries.map((query) => query.text)),
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("실제 마이그레이션 실행기가 단일 명령 prepared query로 설치되고 재실행해도 도감을 보존한다", async () => {
  const db = new PGlite();
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost/test");
  vi.spyOn(console, "log").mockImplementation(() => {});
  transport.query.mockImplementation((text: string) => db.query(text));
  transport.transaction.mockImplementation((statements: string[]) =>
    db.transaction(async (tx) => {
      const results = [];
      for (const statement of statements)
        results.push(await tx.query(statement));
      return results;
    }),
  );
  const runner = "../../scripts/migrate.mjs";
  try {
    await import(runner);
    const id = crypto.randomUUID();
    const run = crypto.randomUUID();
    await db.query(
      "INSERT INTO collection_accounts(id,kakao_id,invite_code) VALUES($1,'migration-test','ABCDEF1234')",
      [id],
    );
    await db.query("SELECT register_collection($1,$2,'visual-solo-planned')", [
      id,
      run,
    ]);
    await db.query(
      "UPDATE collection_accounts SET referral_eligible=false WHERE id=$1",
      [id],
    );
    await db.query(
      "INSERT INTO collection_withdrawals VALUES($1,now(),now()+interval '168 hours')",
      ["a".repeat(64)],
    );
    await db.exec(
      "INSERT INTO study_daily(day,version,source,metric,detail,total) VALUES(current_date-400,'history','direct','start','',7)",
    );
    vi.resetModules();
    await import(runner);
    expect(
      (
        await db.query(
          "SELECT type_code FROM collection_cards WHERE account_id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ type_code: "visual-solo-planned" }]);
    const tables = await db.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'",
    );
    expect(tables.rows).toHaveLength(22);
    expect(tables.rows.map((row) => row.table_name)).toEqual(
      expect.arrayContaining(["sdj_qr_rewards", "sdj_prize_cards"]),
    );
    expect((await db.query("SELECT study_rollup()")).rows).toHaveLength(1);
    expect(
      (await db.query("SELECT total FROM study_daily WHERE version='history'"))
        .rows,
    ).toEqual([{ total: 7 }]);
    expect(
      (
        await db.query(
          "SELECT referral_eligible FROM collection_accounts WHERE id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ referral_eligible: false }]);
    expect(
      (await db.query("SELECT identity_hash FROM collection_withdrawals")).rows,
    ).toEqual([{ identity_hash: "a".repeat(64) }]);
  } finally {
    await db.close();
  }
}, 60000);
