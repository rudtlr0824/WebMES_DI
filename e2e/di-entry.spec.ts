import {test,expect,type Page} from "@playwright/test";
import dayjs from "dayjs";

const start=dayjs().subtract(2,"month").format("YYYY-MM-DD");
const end=dayjs().format("YYYY-MM-DD");
const base="http://127.0.0.1:"+(process.env.DI_KEEP_SAMPLE==="yes"?"8896":"8895");
const button=(page:Page,name:string)=>page.getByRole("button",{name,exact:true});
const field=(page:Page,name:string)=>page.getByLabel(name,{exact:true});
const esc=(page:Page)=>page.keyboard.press("Escape");
const discard=async(page:Page,accept:boolean)=>{
  const prompt=page.waitForEvent("dialog",{timeout:4000});
  const key=esc(page);
  const dialog=await prompt;
  expect(dialog.message()).toContain("저장하지 않은");
  if(accept) await dialog.accept(); else await dialog.dismiss();
  await key;
};
test.beforeEach(async({request})=>{
  expect(await (await request.get(base+"/__di_preview")).text()).toBe(base.endsWith("8896")?"di-local-sandbox":"di-in-memory");
});
test("제품 하단 크기 조절과 툴·생산능력 Esc",async({page},info)=>{
  await page.goto(base+"/basic-code-management/product-master");
  const bar=page.locator(".di-product-split .splitter--horizontal");
  await expect(bar).toBeVisible();
  const y=async()=> (await bar.boundingBox())!.y;
  const drag=async(delta:number)=>{
    const pos=(await bar.boundingBox())!;
    await page.mouse.move(pos.x+pos.width/2,pos.y+4);
    await page.mouse.down();
    await page.mouse.move(pos.x+pos.width/2,pos.y+4+delta,{steps:10});
    await page.mouse.up();
  };
  const before=await y();
  await drag(-65);
  expect(await y()).toBeLessThan(before-35);
  await drag(65);
  expect(await y()).toBeGreaterThan(before-25);
  await page.locator(".dx-data-row").getByText("T-P02",{exact:true}).first().click();
  await expect(page.locator(".di-product-details")).toContainText("TOOL-02");
  await page.screenshot({path:info.outputPath("product.png")});
  await button(page,"툴 추가").click();
  await field(page,"툴 번호").fill("T-CANCEL");
  await discard(page,false);
  await expect(field(page,"툴 번호")).toHaveValue("T-CANCEL");
  await discard(page,true);
  await expect(field(page,"툴 번호")).toHaveCount(0);
  await button(page,"생산능력 추가").click();
  await esc(page);
  await expect(page.locator("form.di-entry")).toHaveCount(0);
  await button(page,"추가").click();
  await expect(field(page,"품목코드")).toBeVisible();
  await esc(page);
  await expect(page.locator("form.di-entry")).toHaveCount(0);
});

test("기간 초기화, 작업지시와 일반 행 Esc", async({page})=>{
  for(const path of ["production-management/custom-production","production-management/planned-production","production-management/performance-registration","di/utilities"]){
    const initial=page.waitForResponse(r=>r.url().includes("/api/di/")&&r.request().method()==="GET");
    await page.goto(base+"/"+path);
    const url=new URL((await initial).url());
    expect(url.searchParams.get("start")).toBe(start);
    expect(url.searchParams.get("end")).toBe(end);
    await expect(field(page,"시작일")).toHaveValue(start);
    await expect(field(page,"종료일")).toHaveValue(end);
    await field(page,"시작일").fill("2025-01-01");
    await button(page,"초기화").click();
    await expect(field(page,"시작일")).toHaveValue(start);
    await button(page,"추가").click();
    await expect(page.locator("form.di-entry")).toBeVisible();
    await esc(page);
    await expect(page.locator("form.di-entry")).toHaveCount(0);
    await button(page,"추가").click();
    await field(page,"비고").fill("입력 유지 확인");
    await discard(page,false);
    await expect(field(page,"비고")).toHaveValue("입력 유지 확인");
    await discard(page,true);
    await expect(page.locator("form.di-entry")).toHaveCount(0);
  }
});
test("수주등록 원본 및 대일 공통 날짜, 저장 수주에 바로 행추가와 행삭제",async({page},info)=>{
  for(const path of ["sales-management/order-registration","di/sales-order"]){
    await page.goto(base+"/"+path);
    await expect(page.locator(".filter__date-wrapper input.dx-texteditor-input").first()).toHaveValue(start);
    await expect(page.locator(".filter__date-wrapper input.dx-texteditor-input").last()).toHaveValue(end);
  }
  await button(page,"추가").click();
  await expect(field(page,"수주번호")).toHaveValue("저장 시 자동 생성");
  await esc(page);
  await expect(button(page,"취소")).toHaveCount(0);
  if(base.endsWith("8895")){
    await button(page,"추가").click();
    for(const [name,value] of [["고객사","TEST-01"],["제품 1","T-P01"]]){
      await field(page,name).click();
      await page.locator(".dx-list-item:visible").filter({hasText:value}).first().click();
    }
    await field(page,"수주량 1").fill("37");
    await button(page,"저장").click();
    await expect(button(page,"취소")).toHaveCount(0);
  }
  const rows=page.locator(".di-sales-details tbody tr");
  await expect(rows.first()).toBeVisible();
  const count=await rows.count();
  await page.screenshot({path:info.outputPath("sales.png")});
  for(let n=1;n<=3;n++){
    await button(page,"행추가").click();
    await expect(rows).toHaveCount(count+n);
  }
  await button(page,"행삭제").click();
  await expect(rows).toHaveCount(count+2);
  await page.screenshot({path:info.outputPath("more.png")});
  await discard(page,false);
  await expect(rows).toHaveCount(count+2);
  if(base.endsWith("8896")){
    await discard(page,true);
    await expect(rows).toHaveCount(count);
    return;
  }
  for(let n=2;n<=3;n++){
    const input=field(page,"제품 "+n);
    await input.click();
    await expect(input).toHaveAttribute("aria-expanded","true");
    const list=await input.getAttribute("aria-controls");
    await page.locator("#"+list+" .dx-list-item").filter({hasText:"T-P01"}).click({timeout:6000});
    await expect(input).toHaveValue(/T-P01/);
    await field(page,"수주량 "+n).fill(String(n));
  }
  await button(page,"저장").click();
  await expect(button(page,"취소")).toHaveCount(0);
  await page.reload();
  await expect(rows).toHaveCount(3);
  await expect(page.locator(".di-sales-details footer")).toContainText("42장");
});
