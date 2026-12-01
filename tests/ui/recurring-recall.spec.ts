import { test, expect } from "@playwright/test";
test("Aprender prioriza los fallos por día; la comprobación sobrevive al cierre y no toca media ni FSRS", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://127.0.0.1:4175/tests/ui/index.html");
  await expect(
    page.getByRole("heading", { name: "Vamos con lo de hoy" }),
  ).toBeVisible();
  await page.evaluate(async () => {
    const qa = (window as any).__opogcQA,
      s = structuredClone(qa.state()),
      base = s.cards.find((c: any) => c.id === "basic1");
    s.folders.push({
      ...s.folders[0],
      parentId: null,
      id: "exam",
      name: "Prueba recurrente",
    });
    for (let i = 0; i < 20; i++)
      s.cards.push({
        ...base,
        id: "mem" + i,
        folderId: "exam",
        front: "<p>Pregunta memoria " + i + "</p>",
        back: "<p>Respuesta memoria " + i + "</p>",
      });
    for (let i = 0; i < 3; i++)
      for (let c = 0; c < 2; c++)
        s.reviews.push({
          id: "prior" + c + "-" + i,
          cardId: "mem" + c,
          score: 2.5,
          rating: "again",
          correct: false,
          cardSessionId: c ? "distinta" + i : "mismo",
          scoreKind: c || !i ? "recall" : "reinforcement",
          reinforcement: !c && !!i,
          reviewedAt: new Date(
            Date.parse("2026-10-10T10:00:00Z") + i * (c ? 864e5 : 1000),
          ).toISOString(),
        });
    await qa.receive(s);
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const state = () => page.evaluate(() => (window as any).__opogcQA.state());
  await page
    .locator(".ux-bottom-nav")
    .getByRole("button", { name: "Biblioteca", exact: true })
    .click();
  await button("Entrar en Prueba recurrente").click();
  await button("Aprender este tema").click();
  await expect(page.locator(".review-prompt")).toHaveText("Pregunta memoria 1");
  await button("Salir").click();
  await expect(page.locator(".review-overlay")).toHaveCount(0);
  await page.evaluate(async () => {
    const qa=(window as any).__opogcQA, s=structuredClone(qa.state());
    const session=s.settings.activeCardSession;
    for (const v of [session,s.settings["cardSession:"+session.id]]) delete v.learningEvents;
    await qa.receive(s);
  });
  await page.reload(); await page.getByRole("button",{name:/Continuar sesión/}).first().click();
  const suggestion = button("Practicar solo la parte que olvido");
  await expect(suggestion).toHaveCount(0);
  await button("Mostrar respuesta").click();
  await suggestion.click();
  const dialog = page.getByRole("dialog", { name: "Crear tarjeta derivada" });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: "Cerrar", exact: true })
    .first()
    .click();
  await expect(page.locator(".review-prompt")).toHaveText("Pregunta memoria 1");
  await button("Suficiente").click();
  await expect
    .poll(
      async () =>
        (await state()).settings.activeCardSession?.items.find(
          (i: any) => i.id === "mem1",
        )?.confirmation,
    )
    .toBe("pending");
  const initial = (await state()).settings.activeCardSession;
  expect(initial.items.find((i: any) => i.id === "mem1").confirmation).toBe(
    "pending",
  );
  const initialCard = (await state()).cards.find((c: any) => c.id === "mem1");
  for (let i = 0; i < 16; i++) {
    await expect(page.locator(".review-prompt")).not.toHaveText(
      "Pregunta memoria 1",
    );
    await button("Mostrar respuesta").click();
    await button("Notable").click();
  }
  await expect(page.locator(".review-prompt")).toHaveText("Pregunta memoria 1");
  await expect(page.getByText(/Comprobación de Suficiente ·/)).toBeVisible();
  await button("Salir").click();
  await expect(page.locator(".review-overlay")).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("button", { name: /Continuar sesión/ })
    .first()
    .click();
  await expect(page.locator(".review-prompt")).toHaveText("Pregunta memoria 1");
  await button("Mostrar respuesta").click();
  await expect(page.locator(".recall-score")).toContainText("Media 3,25");
  await button("Sobresaliente").click();
  await expect
    .poll(
      async () =>
        (await state()).reviews.filter(
          (r: any) => r.cardId === "mem1" && r.cardSessionId === initial.id,
        ).length,
    )
    .toBe(2);
  const s = await state(),
    rows = s.reviews
      .filter((r: any) => r.cardId === "mem1" && r.cardSessionId === initial.id)
      .sort((a: any, b: any) => a.reviewedAt.localeCompare(b.reviewedAt));
  expect(rows.map((r: any) => [r.score, r.scoreKind])).toEqual([
    [5.5, "recall"],
    [9.5, "reinforcement"],
  ]);
  expect(rows[1].learningContext).toBe("sufficient-check");
  expect(rows[1].fsrsAfter).toEqual(rows[1].fsrsBefore);
  expect(s.cards.find((c: any) => c.id === "mem1")).toEqual(initialCard);
  expect(
    s.settings.activeCardSession.items.find((i: any) => i.id === "mem1")
      .confirmation,
  ).toBe("done");
});
