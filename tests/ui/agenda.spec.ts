import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const path = "docs/ejemplos/Agenda-2-al-6-diciembre.json",
  sample = readFileSync(path, "utf8");
const btn = (p: Page, n: string) =>
  p.getByRole("button", { name: n, exact: true });
async function pick(p: Page, date: string) {
  await p.getByRole("button", { name: /^Día del plan:/ }).click();
  await p.locator('[data-date="' + date + '"]').click();
}
async function open(p: Page, w: number, h: number) {
  await p.setViewportSize({ width: w, height: h });
  await p.goto("http://127.0.0.1:4175/tests/ui/index.html");
  await p.locator(".ag-today").click();
}
for (const [w, h] of [
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
])
  test(
    "Plan importado: vista previa, cambio de día, marca y reapertura " + w,
    async ({ page: p }) => {
      await p.emulateMedia({ colorScheme: "dark" });
      await open(p, w, h);
      await btn(p, "Importar desde ChatGPT").click();
      const s = p.getByRole("dialog");
      await expect(s).toBeFocused();
      if (w === 390) await s.locator("input[type=file]").setInputFiles(path);
      else {
        await s.getByLabel("Plan en JSON").fill(sample);
        await btn(p, "Previsualizar").click();
      }
      await expect(s.locator(".ag-day-head")).toContainText(
        "3 h 15 min + academia",
      );
      await expect(s).toContainText("23 bloques");
      await btn(p, "Guardar plan").click();
      await expect(s).toHaveCount(0);
      await pick(p, "2026-12-02");
      await expect(p.locator(".ag-list li")).toHaveCount(4);
      await btn(p, "Completar: Academia").click();
      await expect(p.locator(".ag-count strong")).toHaveText("1/23");
      await pick(p, "2026-12-03");
      await expect(p.locator(".ag-list")).toContainText("Carta de Turín");
      await expect(p.locator(".ag-count strong")).toHaveText("1/23");
      await expect(p.locator(".ag-day-head")).toContainText("8 h");
      await pick(p, "2026-12-02");
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      if (w === 390)
        await p.screenshot({ path: "test-results/agenda-movil.png" });
      await p.reload();
      await p.locator(".ag-today").click();
      await expect(p.locator(".ag-count strong")).toHaveText("1/23");
      await btn(p, "Opciones de agenda").click();
      await btn(p, "Importar desde ChatGPT").click();
      await s.getByLabel("Plan en JSON").fill(sample);
      await btn(p, "Previsualizar").click();
      await btn(p, "Guardar plan").click();
      await expect(p.locator(".ag-count strong")).toHaveText("1/23");
      await expect(
        p.getByText("Este plan ya estaba importado.", { exact: false }),
      ).toBeVisible();
    },
  );
test("Editor manual, mover a otro día, cambiar de plan, cancelar y eliminar", async ({
  page: p,
}) => {
  await open(p, 390, 844);
  await btn(p, "Crear un plan").click();
  await p.getByLabel("Nombre del plan").fill("Mi academia");
  await btn(p, "Crear plan").click();
  await btn(p, "Añadir bloque").click();
  const s = p.getByRole("dialog");
  await expect(s).toBeFocused();
  await s.getByLabel("Materia o actividad").fill("Mi repaso");
  await s.getByLabel("Día", { exact: true }).fill("2026-12-06");
  await s.getByLabel("De", { exact: true }).fill("15:00");
  await s.getByLabel("A", { exact: true }).fill("16:00");
  await s.getByLabel("Tipo de bloque").selectOption("repaso");
  await btn(p, "Guardar bloque").click();
  await expect(p.locator(".ag-day-head")).toContainText("Domingo");
  await btn(p, "Completar: Mi repaso").click();
  await btn(p, "Editar: Mi repaso").click();
  await s.getByLabel("Día", { exact: true }).fill("2026-12-07");
  await s.getByLabel("Detalle (opcional)").fill("En papel");
  await btn(p, "Guardar bloque").click();
  await expect(p.locator(".ag-list")).toContainText("En papel");
  await expect(p.locator(".ag-day-head")).toContainText("Lunes");
  await expect(p.locator(".ag-count strong")).toHaveText("1/1");
  await btn(p, "Opciones de agenda").click();
  await btn(p, "Crear otro plan").click();
  await s.getByLabel("Nombre del plan").fill("Otra semana");
  await btn(p, "Crear plan").click();
  await btn(p, "Opciones de agenda").click();
  await btn(p, "Mis planes (2)").click();
  await btn(p, "Mi academia").click();
  await btn(p, "Editar: Mi repaso").click();
  await btn(p, "Eliminar bloque").click();
  await btn(p, "Conservar").click();
  await btn(p, "Cerrar").click();
  await expect(p.locator(".ag-list li")).toHaveCount(1);
  await btn(p, "Editar: Mi repaso").click();
  await btn(p, "Eliminar bloque").click();
  await btn(p, "Sí, eliminar bloque").click();
  await expect(p.locator(".ag-count strong")).toHaveText("0/0");
});
test("Una importación inválida o cancelada no crea filas", async ({
  page: p,
}) => {
  await open(p, 430, 932);
  await btn(p, "Importar desde ChatGPT").click();
  await p.getByLabel("Plan en JSON").fill("{");
  await btn(p, "Previsualizar").click();
  await expect(p.getByRole("alert")).toBeVisible();
  await p.getByLabel("Plan en JSON").fill(sample);
  await btn(p, "Previsualizar").click();
  await btn(p, "Cerrar").click();
  await expect(btn(p, "Crear un plan")).toBeVisible();
});

test("Calendario: elegir un día libre, crear ahí y navegar por meses sin perder las marcas", async ({
  page: p,
}) => {
  await open(p, 390, 844);
  await btn(p, "Importar desde ChatGPT").click();
  const s = p.getByRole("dialog");
  await s.getByLabel("Plan en JSON").fill("\`\`\`json\n" + sample + "\n\`\`\`");
  await btn(p, "Previsualizar").click();
  await s.getByRole("button", { name: /^Día del plan:/ }).click();
  await expect(s.locator('[data-date="2026-12-02"]')).toHaveAttribute(
    "data-marked",
    "true",
  );
  await s.locator('[data-date="2026-12-02"]').press("Escape");
  await expect(s).toBeVisible();
  await expect(
    s.getByRole("group", { name: "Calendario del plan" }),
  ).toHaveCount(0);
  await btn(p, "Guardar plan").click();
  await expect(s).toHaveCount(0);
  await pick(p, "2026-12-31");
  await expect(p.locator(".ag-empty-day")).toBeVisible();
  await expect(p.locator(".ag-count strong")).toHaveText("0/23");
  await btn(p, "Añadir bloque").click();
  await expect(s.getByLabel("Día", { exact: true })).toHaveValue("2026-12-31");
  await s.getByLabel("Materia o actividad").fill("Último repaso del año");
  await btn(p, "Guardar bloque").click();
  await btn(p, "Completar: Último repaso del año").click();
  await expect(p.locator(".ag-count strong")).toHaveText("1/24");
  const trigger = p.getByRole("button", { name: /^Día del plan:/ });
  await trigger.click();
  const old = p.locator('[data-date="2026-12-31"]');
  await expect(old).toBeFocused();
  await old.press("ArrowRight");
  const next = p.locator('[data-date="2027-01-01"]');
  await expect(next).toBeFocused();
  await next.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("enero de 2027");
  await trigger.click();
  await btn(p, "Mes anterior").click();
  await p.locator('[data-date="2026-12-31"]').click();
  await expect(btn(p, "Marcar pendiente: Último repaso del año")).toBeVisible();
  await trigger.click();
  await btn(p, "Ir a hoy").click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
