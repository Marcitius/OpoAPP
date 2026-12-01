import { test, expect, type Page, type Locator } from "@playwright/test";
const fixture = "http://127.0.0.1:4175/tests/ui/index.html";
const exported = "http://127.0.0.1:3001/";
test.use({serviceWorkers:"block"});
const nav = (p: Page, name: string) => p.locator((p.viewportSize()?.width??390)>=1000?".ux-sidebar":".ux-bottom-nav").getByRole("button",{name,exact:true}).click();
async function contrast(node: Locator) {
  return node.evaluate(el => {
    const nums = (s:string)=>(s.match(/[\d.]+/g)??[]).map(Number);
    const lum = (values:number[])=>values.slice(0,3).map(n=>n/255<=.04045?n/255/12.92:((n/255+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);
    const fg=lum(nums(getComputedStyle(el).color)); let bg=1;
    for(let p:Element|null=el;p;p=p.parentElement){const c=nums(getComputedStyle(p).backgroundColor);if(c.length===3||c[3]>.95){bg=lum(c);break}}
    return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
  });
}
for(const width of [390,1366]) test("Elegir apariencia y continuar la sesión a "+width,async({page})=>{
  await page.setViewportSize({width,height:844}); await page.emulateMedia({colorScheme:"dark"}); await page.goto(fixture);
  const root=page.locator("html"); await expect(root).toHaveAttribute("data-theme","dark");
  await expect(page.locator(".app-shell")).toHaveCSS("background-color","rgb(17, 26, 22)");
  await nav(page,"Más"); await expect(page.getByLabel("Según el dispositivo")).toBeChecked(); await page.getByLabel("Claro",{exact:true}).check();
  await page.reload(); await expect(root).toHaveCSS("color-scheme","light"); await nav(page,"Más"); await expect(page.getByLabel("Claro",{exact:true})).toBeChecked();
  await page.getByLabel("Oscuro",{exact:true}).check(); await page.emulateMedia({colorScheme:"light"}); await expect(root).toHaveCSS("color-scheme","dark");
  await page.getByLabel("Según el dispositivo").check(); await expect(root).toHaveCSS("color-scheme","light"); await page.emulateMedia({colorScheme:"dark"}); await expect(root).toHaveCSS("color-scheme","dark");
  await nav(page,"Biblioteca"); await page.getByRole("textbox",{name:"Buscar biblioteca"}).fill("Artículo 53"); await page.locator(".library-card-row .library-row-main").first().click();
  await expect(page.getByRole("button",{name:"Mostrar respuesta",exact:true})).toBeVisible();
  expect(await contrast(page.locator(".review-prompt").first())).toBeGreaterThanOrEqual(4.5);
  await page.getByRole("button",{name:"Mostrar respuesta",exact:true}).click();
  for(const name of ["Suspendida","Suficiente","Notable","Sobresaliente"])expect(await contrast(page.getByRole("button",{name,exact:true}))).toBeGreaterThanOrEqual(4.5);
  await page.emulateMedia({colorScheme:"light"}); await expect(root).toHaveCSS("color-scheme","light"); await expect(page.getByRole("button",{name:"Notable",exact:true})).toBeVisible();
});
test("Preferencia persistida antes de hidratar React",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("opogc:appearance","dark")); await page.emulateMedia({colorScheme:"light"}); await page.route(/\/_next\/.*\.js(?:\?|$)/,route=>route.abort()); await page.goto(exported);
  await expect(page.locator("html")).toHaveCSS("color-scheme","dark"); await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content","#15221d");
});
test("Actualización entre pestañas",async({page,context})=>{
  await page.goto(fixture); const other=await context.newPage(); await other.goto(fixture);
  await nav(page,"Más"); await nav(other,"Más"); await page.getByLabel("Oscuro",{exact:true}).check(); await expect(other.getByLabel("Oscuro",{exact:true})).toBeChecked(); await expect(other.locator("html")).toHaveCSS("color-scheme","dark");
});
test("Material legible en oscuro e impresión en claro",async({page})=>{
  await page.setViewportSize({width:390,height:844}); await page.emulateMedia({colorScheme:"dark"}); await page.goto(fixture); await nav(page,"Más"); await page.getByRole("button",{name:/Material de estudio/}).click();
  await page.getByRole("button",{name:/\+ Nuevo/}).click(); const field=page.getByRole("textbox",{name:"Nombre del apartado"}); await field.fill("Tema nocturno"); expect(await contrast(field)).toBeGreaterThanOrEqual(4.5); await page.getByRole("button",{name:"Guardar apartado",exact:true}).click();
  await page.getByRole("button",{name:"Abrir contenido de Tema nocturno",exact:true}).click();
  const editor=page.locator(".material-prose"); await expect(editor).toBeVisible(); expect(await contrast(editor)).toBeGreaterThanOrEqual(4.5);
  await page.emulateMedia({media:"print",colorScheme:"dark"}); await expect(page.locator("html")).toHaveCSS("color-scheme","light"); await expect(page.locator(".material-editor").first()).toHaveCSS("background-color","rgb(255, 255, 255)");
});
test("El modo automático funciona sin almacenamiento",async({page})=>{
  await page.addInitScript(()=>{Object.defineProperty(window,"localStorage",{get(){throw new Error("Almacenamiento bloqueado")}})});
  await page.emulateMedia({colorScheme:"dark"});await page.goto(exported);await expect(page.locator("html")).toHaveAttribute("data-appearance","system");await expect(page.locator("html")).toHaveCSS("color-scheme","dark");await page.emulateMedia({colorScheme:"light"});await expect(page.locator("html")).toHaveCSS("color-scheme","light");
});
