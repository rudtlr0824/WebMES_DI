import {test,expect} from "@playwright/test";

test("수주 상세 두 행과 분할 LOT, 독립 생산계획에서 실적으로 직접 연결",async({page},info)=>{
  test.setTimeout(180000);
  const persist=process.env.DI_KEEP_SAMPLE==="yes";
  const base="http://127.0.0.1:"+(persist?"8896":"8895");
  expect(await (await page.request.get(base+"/__di_preview")).text()).toBe(persist?"di-local-sandbox":"di-in-memory");
  const tag=persist?"QA-29-SPLIT":"SPLIT-"+Date.now();
  const customer=persist?"QA-29-CO":"TEST-01";
  const product=persist?"QA-29-P":"T-P01";
  const machine=persist?"QA-29-C":"T-C02";
  const go=async(path:string)=>{await page.goto(base+path);};
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  const field=(name:string)=>page.getByLabel(name,{exact:true});
  const pick=async(name:string,q:string)=>{
    await field(name).click();
    await field(name).fill(q);
    await page.locator(".dx-list-item:visible").filter({hasText:q}).first().click();
  };
  const save=async()=>{
    const result=page.waitForResponse(r=>r.request().method()==="POST" && r.url().includes("/api/di/"));
    await button("저장").click();
    const res=await result;
    expect(res.status(),await res.text()).toBe(200);
    await expect(button("취소")).toHaveCount(0);
    return (await res.json()).data;
  };
  const shot=async(name:string)=>page.screenshot({path:info.outputPath(name+".png")});
  await go("/di/sales-order");
  await button("추가").click();
  await pick("고객사",customer);
  await pick("제품 1",product);
  await field("수주량 1").fill("100");
  await field("상세 비고 1").fill("분할 지시 시험");
  await button("행추가").click();
  await pick("제품 2",product);
  await field("수주량 2").fill("15");
  await field("상세 비고 2").fill("미지시 잔량 시험");
  await field("수주 비고").fill(tag);
  const so=(await save()).code;
  console.log("수주",so);
  await expect(page.locator(".di-sales-panel").last()).toContainText(so);
  await shot("sales");
  for(const [suffix,qty,balance] of [["A","60","100"],["B","40","40"]]){
    await go("/production-management/custom-production");
    await button("추가").click();
    await pick("수주번호",so);
    await field("수주 상세").click();
    await page.locator(".dx-list-item:visible").filter({hasText:"잔량 "+balance+"장"}).first().click();
    await expect(field("지시 수량 (장)")).toHaveValue(balance);
    await field("지시 수량 (장)").fill(qty);
    await field("LOT 번호").fill(tag+"-"+suffix);
    await shot("order-"+suffix);
    await save();
    await expect(page.locator(".di-panel")).toContainText(tag+"-"+suffix);
  }
  await go("/di/sales-order");
  await expect(page.locator(".di-sales-panel").last()).toContainText("미지시 잔량 15장");
  await shot("balance");
  await go("/production-management/planned-production");
  await button("추가").click();
  await expect(field("수주번호")).toHaveCount(0);
  await pick("제품",product);
  await field("지시 수량 (장)").fill("10");
  await field("LOT 번호").fill(tag+"-P");
  await shot("plan");
  await save();
  for(const [suffix,qty,start,end] of [["A","60","13:00","13:40"],["B","40","13:40","14:10"],["P","10","14:10","14:30"]]){
    await go("/production-management/performance-registration");
    await button("추가").click();
    await pick("LOT / 수주",tag+"-"+suffix);
    await pick("설비",machine);
    await expect(field("투입량 (장)")).toHaveValue(qty);
    await field("시작 시각").fill(start);
    await field("종료 시각").fill(end);
    await shot("run-"+suffix);
    await save();
    await expect(page.locator(".di-panel")).toContainText(tag+"-"+suffix);
  }
  await go("/sales-management/order-status");
  await expect(page.locator(".di-panel")).toContainText(tag+"-A");
  await expect(page.locator(".di-panel")).not.toContainText(tag+"-P");
});
