import { test, expect, type Page } from "@playwright/test";
const base = "http://127.0.0.1:4175/tests/ui/index.html";
async function mockViewport(p: Page) {
  await p.addInitScript(() => {
    const v = window.visualViewport!;
    let h = 0,
      y = 0,
      z = 1;
    Object.defineProperties(v, {
      height: { configurable: true, get: () => h || window.innerHeight },
      offsetTop: { configurable: true, get: () => y },
      scale: { configurable: true, get: () => z },
    });
    Object.assign(window, {
      resizeKeyboard: (height: number, top = 0, scale = 1) => {
        h = height;
        y = top;
        z = scale;
        v.dispatchEvent(new Event("resize"));
      },
    });
  });
}
const viewport = (p: Page, h: number, y = 0, scale = 1) =>
  p.evaluate(
    ([h, y, s]) => (window as any).resizeKeyboard(h, y, s),
    [h, y, scale],
  );
const button = (p: Page, n: string) =>
  p.getByRole("button", { name: n, exact: true });
async function manualPlan(p: Page) {
  await p.goto(base);
  await p.locator(".ag-today").click();
  await button(p, "Crear un plan").click();
  await p.getByLabel("Nombre del plan").fill("Mi agenda");
  await button(p, "Crear plan").click();
}
test.describe("Teclado táctil", () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [w, h, available] of [
    [390, 844, 386],
    [768, 1024, 482],
    [1024, 768, 365],
  ])
    test(
      "Añadir bloque mantiene fija la página y muestra el campo al abrir el teclado " +
        w,
      async ({ page: p }) => {
        await p.setViewportSize({ width: w, height: h });
        await mockViewport(p);
        await manualPlan(p);
        const add = button(p, "Añadir bloque");
        await add.scrollIntoViewIfNeeded();
        const bg = p.locator(".ag-plan-head"),
          before = (await bg.boundingBox())!.y;
        await add.click();
        const s = p.getByRole("dialog");
        await expect(s).toBeFocused();
        await expect(p.locator("html")).toHaveClass(/opogc-surface-locked/);
        const note = s.getByLabel("Detalle (opcional)");
        await s.getByLabel("Materia o actividad").fill("Turno de tarde");
        await note.fill("Repasar quién decide");
        const original = await note.evaluate(
          (e) => (e as HTMLTextAreaElement).selectionStart,
        );
        await viewport(p, available, 13);
        await expect(p.locator("html")).toHaveAttribute(
          "data-soft-keyboard",
          "",
        );
        await expect
          .poll(async () => {
            const r = (await note.boundingBox())!,
              body = (await s.locator(".sheet-content").boundingBox())!;
            return (
              r.y >= Math.max(13, body.y) - 1 &&
              r.y + r.height <= available + 13
            );
          })
          .toBe(true);
        await expect(note).toBeFocused();
        expect(
          await note.evaluate((e) => (e as HTMLTextAreaElement).selectionStart),
        ).toBe(original);
        expect(Math.abs((await bg.boundingBox())!.y - before)).toBeLessThan(3);
        const titleY = (await s.locator(".sheet-header").boundingBox())!.y;
        await note.press("End");
        await p.keyboard.type(" otra vez");
        expect(
          Math.abs(
            (await s.locator(".sheet-header").boundingBox())!.y - titleY,
          ),
        ).toBeLessThan(2);
        expect(
          await note.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
        ).toBeGreaterThanOrEqual(16);
        await viewport(p, 0);
        await expect(p.locator("html")).not.toHaveAttribute(
          "data-soft-keyboard",
          "",
        );
        await button(p, "Guardar bloque").click();
        await expect(s).toHaveCount(0);
        await expect(
          p.getByText("Repasar quién decide otra vez"),
        ).toBeVisible();
      },
    );
  test("Material: el cursor de un documento largo queda por encima del teclado sin saltar al comienzo", async ({
    page: p,
  }) => {
    await p.setViewportSize({ width: 768, height: 1024 });
    await mockViewport(p);
    await p.goto(base);
    await p
      .locator(".ux-bottom-nav")
      .getByRole("button", { name: "Más", exact: true })
      .click();
    await p.getByRole("button", { name: /Material de estudio/ }).click();
    await p.getByRole("button", { name: /\+ Nuevo/ }).click();
    await p.getByRole("textbox", { name: "Nombre del apartado" }).fill("Carta");
    await button(p, "Guardar apartado").click();
    await button(p, "Abrir contenido de Carta").click();
    const editor = p.locator(".material-prose");
    await editor.click();
    const offset = await editor.evaluate((el) => {
      const e = (el as any).editor;
      e.commands.setContent(
        Array.from(
          { length: 45 },
          (_, i) => "<p>Bloque de estudio " + i + "</p>",
        ).join(""),
      );
      e.commands.setTextSelection(e.state.doc.content.size - 1);
      e.view.focus();
      return e.state.selection.from;
    });
    await viewport(p, 438, 9);
    await expect(p.locator("html")).toHaveAttribute("data-soft-keyboard", "");
    await expect
      .poll(() =>
        p.evaluate(() => {
          const r = getSelection()!.getRangeAt(0).getBoundingClientRect();
          return r.height > 0 && r.top > 9 && r.bottom < 447;
        }),
      )
      .toBe(true);
    expect(
      await editor.evaluate((el) => (el as any).editor.state.selection.from),
    ).toBe(offset);
    await p.keyboard.type(" fin");
    await expect(editor).toContainText("44 fin");
  });
  test("Buscador de Biblioteca: un campo fuera de un formulario sigue visible y el teclado físico no activa el ajuste", async ({
    page: p,
  }) => {
    await p.setViewportSize({ width: 390, height: 844 });
    await mockViewport(p);
    await p.goto(base);
    await p
      .locator(".ux-bottom-nav")
      .getByRole("button", { name: "Biblioteca", exact: true })
      .click();
    const search = p.getByPlaceholder("Buscar temas o tarjetas");
    await search.fill("Constitución");
    await expect(p.locator("html")).not.toHaveAttribute(
      "data-soft-keyboard",
      "",
    );
    await viewport(p, 265);
    await expect(p.locator("html")).toHaveAttribute("data-soft-keyboard", "");
    await expect
      .poll(async () => {
        const r = (await search.boundingBox())!;
        return r.y >= 0 && r.y + r.height <= 265;
      })
      .toBe(true);
    await expect(search).toHaveValue("Constitución");
  });
  test("Android con ventana que se encoge y sin desfase vertical", async ({
    page: p,
  }) => {
    await p.setViewportSize({ width: 390, height: 844 });
    await manualPlan(p);
    await button(p, "Añadir bloque").click();
    const field = p.getByLabel("Detalle (opcional)");
    await field.fill("Una nota");
    await p.setViewportSize({ width: 390, height: 410 });
    await expect(p.locator("html")).toHaveAttribute("data-soft-keyboard", "");
    await expect
      .poll(async () => {
        const r = (await field.boundingBox())!;
        return r.y > 0 && r.y + r.height <= 410;
      })
      .toBe(true);
    await p.setViewportSize({ width: 390, height: 844 });
    await expect(p.locator("html")).not.toHaveAttribute(
      "data-soft-keyboard",
      "",
    );
  });
});
test("Con teclado físico el formulario conserva la disposición de escritorio", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1366, height: 768 });
  await mockViewport(p);
  await manualPlan(p);
  await button(p, "Añadir bloque").click();
  const field = p.getByLabel("Materia o actividad");
  await field.fill("Estudiar");
  await expect(field).toBeFocused();
  await expect(p.locator("html")).not.toHaveAttribute("data-soft-keyboard", "");
  expect((await p.getByRole("dialog").boundingBox())!.width).toBeLessThan(800);
});
