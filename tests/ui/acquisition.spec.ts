import { test, expect } from "@playwright/test";
import { parseStudyTable, tableHtml } from "../../lib/tables/model";
for (const [width, height] of [
  [390, 844],
  [1366, 768],
])
  test(`Aprender sin nota en normal, test, escrita y tabla; ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("http://127.0.0.1:4175/tests/ui/index.html");
    await expect(
      page.getByRole("heading", { name: "Vamos con lo de hoy" }),
    ).toBeVisible();
    const table = parseStudyTable({
      columnas: ["Dato", "Valor"],
      filas: [["Mandato", { contenido: "5 años", evaluable: true }]],
    });
    const data = await page.evaluate(
      async ({ table, html }) => {
        const qa = (window as any).__opogcQA,
          s = structuredClone(qa.state());
        s.folders.push({
          ...s.folders[0],
          id: "lesson",
          name: "Primera lectura",
          parentId: null,
        });
        for (const [index, source] of [
          "basic1",
          "test",
          "written",
          "basic2",
        ].entries()) {
          const c = {
            ...s.cards.find((c: any) => c.id === source),
            id: "lesson" + index,
            folderId: "lesson",
            front: "<p>Ficha " + index + "</p>",
          };
          if (index === 3)
            Object.assign(c, { type: "table", table, back: html });
          s.cards.push(c);
        }
        await qa.receive(s);
        return {
          cards: qa.state().cards.filter((c: any) => c.folderId === "lesson"),
          reviewCount: qa.state().reviews.length,
        };
      },
      { table, html: tableHtml(table) },
    );
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page
      .locator(width < 1000 ? ".ux-bottom-nav" : ".ux-sidebar")
      .getByRole("button", { name: "Biblioteca", exact: true })
      .click();
    await btn("Entrar en Primera lectura").click();
    await btn("Aprender este tema").click();
    for (let i = 0; i < 4; i++) {
      await expect(page.locator(".review-prompt")).toHaveText("Ficha " + i);
      await expect(btn("Aprendida")).toHaveCount(0);
      if (i === 0) await btn("Mostrar respuesta").click();
      else if (i === 3) await btn("Comprobar respuestas").click();
      else await btn("Ver solución").click();
      await expect(btn("Suspendida")).toHaveCount(0);
      await expect(btn("Suficiente")).toHaveCount(0);
      await btn(i === 0 ? "Aprendiendo" : "Aprendida").click();
    }
    await expect(page.locator(".review-prompt")).toHaveText("Ficha 0");
    await btn("Mostrar respuesta").click();
    await btn("Aprendida").click();
    await expect(page.locator(".session-result-v12")).toContainText(
      "Aprendidas",
    );
    const after = await page.evaluate(() => {
      const s = (window as any).__opogcQA.state();
      return {
        cards: s.cards.filter((c: any) => c.folderId === "lesson"),
        reviewCount: s.reviews.length,
        events: s.settings.activeCardSession.learningEvents.map(
          (e: any) => e.mark,
        ),
      };
    });
    expect(after.cards).toEqual(data.cards);
    expect(after.reviewCount).toBe(data.reviewCount);
    expect(after.events).toEqual([
      "learning",
      "learned",
      "learned",
      "learned",
      "learned",
    ]);
  });
