import { expect, test } from "@playwright/test";
import { mockSkills } from "./skill-fixture";

test("포스터 QR에서 실제 배지 카드를 살펴보고 공부캐 검사로 이동한다", async ({
  page,
}) => {
  await page.goto("/events/sdj?from=qr");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("스페셜 이벤트");
  await expect(page.locator('a[href="/admin/sdj-prizes"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /운영자 로그인/ })).toHaveCount(0);
  const samples = page.locator("#examples article");
  await expect(
    page.getByRole("heading", { name: "팡팡스타", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "메이즈런", exact: true }),
  ).toBeVisible();
  const scenes = page.locator("#games figure");
  await expect(scenes).toHaveCount(2);
  for (const scene of await scenes.all()) {
    const image = scene.getByRole("img");
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    const url = await scene.getByRole("link").getAttribute("href");
    expect((await page.request.get(url!)).ok()).toBeTruthy();
  }
  await expect(samples).toHaveCount(2);
  const positions = await samples.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().top),
  );
  expect(Math.abs(positions[0] - positions[1])).toBeLessThan(1);
  for (const sample of await samples.all()) {
    const image = sample.getByRole("img");
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    const link = sample.getByRole("link");
    expect(
      (await page.request.get((await link.getAttribute("href"))!)).ok(),
    ).toBeTruthy();
  }
  await samples.first().getByRole("button", { name: "뒷면 보기" }).click();
  await expect(samples.first()).toContainText("SDJGH-06 (예시)");
  await samples.first().getByRole("button", { name: "앞면 보기" }).click();
  await samples.first().getByText("교표 위치 힌트").click();
  await expect(
    samples.first().getByText("코코아 머그잔을 살펴보세요."),
  ).toBeVisible();
  await expect(page.locator("#participate")).toContainText("10,000원 × 1건");
  await expect(page.locator("#participate")).toContainText("14,000원");
  await expect(
    page.getByRole("button", { name: "카톡으로 로그인하고 내 공부캐 찾기" }),
  ).toBeVisible();
  await expect(page.getByText("도감에서 랜덤 공부캐 카드 열기")).toBeVisible();
});


test("일반 행사 링크에서도 카카오톡 로그인으로 참여를 시작한다", async ({ page }) => {
  await page.goto("/events/sdj");
  await expect(page).toHaveURL(/\/events\/sdj\?from=qr$/);
  await expect(page.locator("#start").getByRole("button", {
    name: "카톡으로 로그인하고 내 공부캐 찾기",
  })).toBeVisible();
  await expect(page.locator('#start a[href="/quiz"]')).toHaveCount(0);
});

test("행사에서 팡팡스타 도감을 열고 새로고침 후에도 캐릭터를 볼 수 있다", async ({ page }) => {
  await page.goto("/events/sdj?from=qr");
  const guide = page.getByRole("link", { name: /팡팡스타 캐릭터 도감/ });
  await expect(guide).toContainText("AI 게임 자세히 살펴보기");
  await guide.click();
  await expect(page).toHaveURL(/\/event-guide\/index\.html$/);
  await expect(page.getByRole("tab")).toHaveCount(4);
  await expect(page.getByRole("tabpanel").getByRole("button")).toHaveCount(4);
  await page.getByRole("button", { name: /루미 .*소개 보기/ }).click();
  await expect(page).toHaveURL(/#lumi$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "루미", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "캐릭터 선택", exact: true }).click();
  await expect(page.getByRole("heading", { name: "공통 기술", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /학교 이벤트/ })).toHaveAttribute(
    "href",
    "/events/sdj?from=qr",
  );
});

test("QR 로그인 복귀 후 보상 상태에 따라 검사·도감으로 이동하고 실패 시 재시도한다", async ({ page }) => {
  await mockSkills(page);
  const url = "/events/sdj?from=qr&bonus=1&auth=success";
  let outcome = "unavailable";
  let claims = 0;
  await page.route("**/api/events/sdj/bonus", async (route) => {
    expect(route.request().method()).toBe("POST");
    claims++;
    await route.fulfill({
      status: outcome === "unavailable" ? 503 : 200,
      json: { status: outcome },
    });
  });
  await page.goto(url);
  await expect(page.locator("#start")).toContainText("다시 눌러 주세요");
  outcome = "awaiting_result";
  await page.locator("#start button").click();
  await expect(page).toHaveURL(/\/quiz$/);
  expect(claims).toBe(2);
  for (outcome of ["granted", "already_granted", "collection_complete"]) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/collection$/);
  }
  expect(claims).toBe(5);
});

test("행사 QR 이미지와 비로그인 지급대장 접근 제한을 확인한다", async ({ request }) => {
  const qr = await request.get("/api/events/sdj/qr");
  expect(qr.status()).toBe(200);
  expect(qr.headers()["content-type"]).toContain("image/png");
  const png = await qr.body();
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(1200);
  const ledger = await request.get("/admin/sdj-prizes");
  expect(ledger.status()).toBe(404);
  expect(await ledger.text()).not.toContain("지급 완료로 표시");
});

test("팡팡스타 조작표·추천 퀴즈·별 모으기·자유 체험·영상 링크가 연결된다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/event-guide/index.html");
  await page.locator("#controls").click();
  await expect(page.locator("#guide")).toBeVisible();
  await page.locator("#guide button").first().click();
  await page.locator("#keyToggle").click();
  await expect(page.locator("#keyGuide")).toBeVisible();
  await page.locator(".quizStart").first().click();
  for (let step = 1; step <= 3; step++) {
    await expect(page.locator("#questions small")).toHaveText(`${step} / 3`);
    await page.locator("#questions button").first().click();
  }
  const chosen = (await page.locator("#questions h3").innerText()).replace(" 추천!", "");
  await page.locator("#questions .ink").click();
  await expect(page.getByRole("heading", { name: chosen, exact: true })).toBeVisible();
  await page.locator("#try").click();
  await page.locator("#challenge").click();
  await page.locator('[data-move="ultimate"]').click();
  await expect(page.locator("#feedback")).toContainText("별 3개가 더 필요");
  for (let star = 1; star <= 3; star++) {
    await page.locator('[data-move="basic"]').click();
    await expect(page.locator("#stars")).toHaveAttribute("aria-label", `별 ${star}개`);
    await expect(page.locator("#skills")).not.toHaveAttribute("aria-busy", "true");
  }
  await page.locator('[data-move="ultimate"]').click();
  await expect(page.locator("#stars")).toHaveAttribute("aria-label", "별 0개");
  await page.locator("#free").click();
  await expect(page.locator("#stars")).toHaveAttribute("aria-label", "별 3개");
  await page.locator('[data-move="skill"]').click();
  await expect(page.locator("#skills")).not.toHaveAttribute("aria-busy", "true");
  await expect(page.locator("#stars")).toHaveAttribute("aria-label", "별 3개");
  await page.locator("#challenge").click();
  await expect(page.locator("#stars")).toHaveAttribute("aria-label", "별 0개");
  await expect(page.locator(".gameplay iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/5jDquQaAbKc/);
  await expect(page.locator(".gameplay a")).toHaveAttribute("href", "https://youtu.be/5jDquQaAbKc");
});
