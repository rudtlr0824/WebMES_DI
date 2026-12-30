import { expect, test } from "@playwright/test";
import dayjs from "dayjs";

// 외부 환경으로 전송하지 않는다. 기본은 8895 메모리 DB, 명시적으로 선택한 경우만 노트북에 보관한다.
test("대일전자 주문·입고·품질·설비 통합 흐름", async ({page}, info) => {
  test.setTimeout(450000);
  const persist = process.env.DI_KEEP_SAMPLE === "yes";
  const base = "http://127.0.0.1:" + (persist ? "8896" : "8895");
  expect(await (await page.request.get(base+"/__di_preview")).text()).toBe(persist ? "di-local-sandbox" : "di-in-memory");
  const tag = persist ? "QA-30" : "DI-" + String(Date.now()).slice(-6);
  const today = dayjs().format("YYYY-MM-DD");
  const next = dayjs().add(1,"day").format("YYYY-MM-DD");
  page.setDefaultTimeout(6000);
  const button = (name:string) => page.getByRole("button",{name,exact:true});
  const entry = page.locator(".di-entry, .di-sales-details");
  const grid = page.locator(".di-panel .dx-datagrid-rowsview");
  const errors:string[] = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{ if (r.status()>=400 && r.url().includes("/api/di/")) errors.push(r.status()+" "+r.url()); });
  async function go(path:string) {
    console.log(path);
    await page.goto(base+"/"+path);
    await expect(page.locator(".di-panel")).toBeVisible();
    await expect(page.locator(".di-tabs")).toHaveCount(0);
  }
  async function pick(label:string,q:string) {
    const input = page.getByLabel(label,{exact:true});
    await input.click();
    await input.fill(q);
    const item = page.locator(".dx-list-item:visible").filter({hasText:q}).first();
    await item.click({timeout:5000});
    await expect(input).toHaveValue(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  async function fill(fields:Record<string,string>) {
    for (const [label,v] of Object.entries(fields)) {
      if (v.startsWith("@")) await pick(label,v.slice(1));
      else if (v.startsWith("=")) await entry.getByLabel(label,{exact:true}).selectOption(v.slice(1));
      else await entry.getByLabel(label,{exact:true}).fill(v);
    }
  }
  async function save() {
    const pending = page.waitForResponse(r=>r.request().method()==="POST" && r.url().includes("/api/di/"),{timeout:6000});
    await entry.getByRole("button",{name:"저장"}).click();
    const response = await pending;
    expect(response.status(), await response.text()).toBe(200);
    await expect(entry).toHaveCount(0);
    await expect(button("추가")).toBeEnabled();
  }
  async function add(fields:Record<string,string>,shot?:string) {
    await button("추가").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await fill(fields);
    if (shot) await page.screenshot({path:info.outputPath(shot+".png")});
    await save();
  }
  async function see(q:string,...values:string[]) {
    await page.getByLabel("자료 검색").fill(q);
    await button("조회").click();
    await expect(grid.first()).toBeVisible();
    for (const v of values) await expect(grid.first()).toContainText(v);
    console.log("확인",q,values);
  }
  const code=tag+"-P", cust=tag+"-CO", machine=tag+"-C", lot=tag+"-LOT";
  // 간편등록 메뉴가 없으므로 메모리 시험 DB에만 조회용 품목·거래처를 준비한다.
  async function fixture(key:"parts"|"partners",values:Record<string,string>) {
    expect(base).toBe("http://127.0.0.1:8895");
    const response=await page.request.post(base+"/api/di/"+key+"/"+key,{
      headers:{Origin:base,Authorization:"Bearer di-trial-DEMO"},
      data:{action:"create",values},maxRedirects:0,
    });
    expect(response.ok()).toBeTruthy();
  }
  const product="basic-code-management/product-master";
  const order="production-management/custom-production";
  const run="production-management/performance-registration";
  const po="di/sub-order";
  const receive="material-management/regular-stock";
  const bit=tag+"-BIT", spare=tag+"-SP";
  const start=process.env.DI_FROM || "base";
  if (start==="base") {
    if(!persist){
      await fixture("parts",{code,name:"검증용 CNC 기판",spec:"500 × 400",unit:"장",kind:"제품"});
      await fixture("partners",{code:cust,name:"검증 거래처",kind:"공용"});
    }
    await go("basic-code-management/equipment-code");
    await add({"코드":machine,"명칭":"검증 CNC","공정":"=CNC","라인":"Q","반복 알람 횟수":"2","감시 구간 (분)":"30","온도 상한 (℃)":"45"});
    await go(product);
    await add({"품목코드":"@"+code,"고객사 코드":"@"+cust,"KPI 분류":"=B1","장당 면적 (㎡)":"0.2"},"product");
    await see(code,"검증용 CNC 기판","500 × 400");
    await go("di/products");
    await see(code,cust);
    await go("di/hole");
    await add({"제품":"@"+code,"홀 단가 (원)":"0.2"});
  }
  if (["base","order"].includes(start)) {
    await go(product);
    await grid.getByText(code,{exact:true}).first().click();
    await button("툴 추가").click();
    await fill({"툴 번호":tag+"-TOOL","레이어":"L1-L2","주경 (mm)":"0.25","장당 홀 수":"1000"});
    await button("저장").click();
    await expect(page.locator(".di-product-details")).toContainText(tag+"-TOOL");
    await button("생산능력 추가").click();
    await fill({"설비":"@"+machine,"시간당 처리량 (장)":"40"});
    await button("저장").click();
    await expect(page.locator(".di-product-details")).toContainText(machine);
    await page.goto(base+"/di/sales-order");
    await button("추가").click();
    await pick("고객사",cust);
    await fill({"납기일":next,"제품 1":"@"+code,"수주량 1":"20"});
    const saved = page.waitForResponse(r=>r.request().method()==="POST" && r.url().endsWith("/api/di/sales-order/save"));
    await button("저장").click();
    const response = await saved;
    expect(response.status()).toBe(200);
    const so = (await response.json()).data.code;
    await expect(button("취소")).toHaveCount(0);
    await expect(page.locator(".di-sales-panel tbody tr").filter({hasText:cust}).getByRole("button",{name:so,exact:true})).toBeVisible();
    await go(order);
    await button("추가").click();
    await fill({"수주번호":"@"+so,"LOT 번호":lot});
    await expect(page.getByLabel("수주 상세",{exact:true})).toHaveValue(new RegExp(code));
    await expect(page.getByLabel("지시 수량 (장)",{exact:true})).toHaveValue("20");
    await page.screenshot({path:info.outputPath("order.png")});
    await save();
    await see(lot,"WO-"+lot,code);
    await go(run);
    await add({"LOT / 수주":"@"+lot,"설비":"@"+machine,"시작 시각":"12:00","종료 시각":"12:30"},"run");
    await go("production-management/performance-status");
    await see(lot,machine,"20","30");
    await page.screenshot({path:info.outputPath("ordered-result.png")});
    const planned=tag+"-PLAN";
    await go("production-management/planned-production");
    await add({"제품":"@"+code,"LOT 번호":planned,"지시 수량 (장)":"8"},"independent");
    await see(planned,"WO-"+planned,code);
    await go(run);
    await add({"LOT / 수주":"@"+planned,"설비":"@"+machine,"시작 시각":"12:30","종료 시각":"12:42"},"plan-run");
    await go("production-management/performance-status");
    await see(planned,machine,"8","12");
    await page.screenshot({path:info.outputPath("plan-result.png")});
    if (process.env.DI_UNTIL_RUN==="yes") {
      expect(errors).toEqual([]);
      return;
    }
    await go("quality-control/frequent-inspection");
    await add({"LOT / 수주":"@"+lot});
    await go("quality-control/self-inspection-status");
    await see(lot,"CNC");
    await go("quality-control/other-work-inspection");
    await add({"LOT / 수주":"@"+lot});
    await go("quality-control/other-work-inspection-status");
    await see(lot,"CNC");
    await go("quality-control/shipping-inspection");
    await add({"LOT / 수주":"@"+lot});
    await go("di/wip");
    await see(lot,"조회된 자료가 없습니다.");
    await go("material-management/sales-delivery");
    await add({"LOT / 수주":"@"+lot,"출하번호":tag+"-OUT","출하량 (장)":"8"});
    await go("sales-management/order-status");
    await see(lot,"부분 출하","12");
    await go("material-management/sales-delivery");
    await add({"LOT / 수주":"@"+lot,"출하번호":tag+"-OUT2"});
    await go("di/delivery");
    await page.getByLabel("종료일",{exact:true}).fill(next);
    await see(lot,"준수");
    await go("di/completions");
    await add({"LOT / 수주":"@"+lot});
    await go("di/daily");
    await see(lot,cust,"4,000","20,000");
    await expect(page.locator(".di-metrics")).toContainText("4,000");
    await go("di/eq-output");
    await see(machine,"28","42","40");
  }

  if (["base","order","buy"].includes(start)) {
    if(!persist) for(const [id,name] of [[bit,"검증 비트"],[spare,"검증 스페어"]])
      await fixture("parts",{code:id,name,unit:"개",kind:"자재"});
    await go("di/items");
    for (const [id,kind] of [[bit,"비트"],[spare,"스페어"]])
      await add({"품목코드":"@"+id,"자재 구분":"="+kind,"단가 (원)":"1000","안전 재고":"2"});
    await go("material-management/other-bills");
    await add({"청구번호":tag+"-REQ","품목":"@"+bit,"수량":"10","요청 부서":"검증 생산팀","납기일":next});
    await see(tag+"-REQ","10,000","대기");
    await page.getByLabel("시험 사용자").selectOption("LEAD");
    await expect(page.getByText("시험 LEAD",{exact:true})).toBeVisible();
    await grid.getByText(tag+"-REQ",{exact:true}).first().click();
    page.once("dialog",d=>d.accept());
    await button("승인").click();
    await expect(grid.first().locator(".dx-data-row").filter({hasText:tag+"-REQ"})).toContainText("승인");
    await page.getByLabel("시험 사용자").selectOption("DEMO");
    await expect(page.getByText("시험 DEMO",{exact:true})).toBeVisible();
    await go(po);
    await add({"발주번호":tag+"-PO","승인 청구":"@"+tag+"-REQ","공급사":"@"+cust});
    await go("quality-control/material-import-inspection");
    await add({"발주번호":"@"+tag+"-PO","불량 수량":"1","불량 사유":"시험 치수 불량"});
    await add({"발주번호":"@"+tag+"-PO"});
    await go("quality-control/import-inspection-status");
    await see(tag+"-PO","시험 치수 불량",bit);
    await go(receive);
    await add({"발주번호":"@"+tag+"-PO"},"receive");
    await go("di/sub-orders");
    await see(tag+"-PO","완납","10,000");
    await go("material-management/production-disbursement");
    await add({"품목":"@"+bit,"수량":"2","사용 LOT":"@"+lot});
    await go(receive);
    await add({"품목":"@"+bit,"유형":"=연마출고","수량":"3"});
    await add({"품목":"@"+bit,"유형":"=재입고","수량":"2"});
    await go("di/sub-stock");
    await see(bit,"7","12","5");
    await go("material-management/other-items");
    await add({"품목":"@"+spare,"수량":"2","비고":"교체 검증용 기초 입고"});
    await go("di/eq-replacement");
    await add({"설비":"@"+machine,"품목":"@"+spare,"수량":"1","교체 사유":"예방 정비"});
    await go("di/eq-spare");
    await see(spare,"부족","1");
  }
  await go("di/eq-pm");
  await add({"설비":"@"+machine,"예방정비 항목":"체결 점검","주기 (일)":"7"});
  await go("di/eq-check");
  await add({"정비 계획":"@"+machine,"점검·조치 내용":"체결 상태 확인"});
  await go("di/eq-pm");
  await see(machine,dayjs().add(7,"day").format("YYYY-MM-DD"));
  await go("di/signals");
  for (const clock of ["12:05","12:10"]) await add({"LOT":"@"+lot,"설비":"@"+machine,"발생 시각":clock,"이벤트":"=비트파손","온도 (℃)":"46"});
  await go("di/eq-alarm");
  await see(machine,"반복 비트파손","온도 상한 초과");
  await go("di/q-bit");
  await see(machine,"2");
  await go("di/q-spc");
  for (const [clock,val] of [["12:03","0.25"],["12:13","0.26"],["12:23","0.24"]])
    await add({"LOT / 수주":"@"+lot,"설비":"@"+machine,"측정 시각":clock,"측정 항목":"홀 직경","단위":"mm","규격 하한":"0.20","규격 상한":"0.30","측정값":val});
  await go("di/q-capability");
  await see(machine,code,"0.25");
  await go("di/q-complaint");
  await add({"LOT / 수주":"@"+lot,"불만 수량":"1","클레임 금액 (원)":"0","접수 내용":"외관 확인 요청","진행 상태":"=완료","재발 방지 대책":"포장 점검","유형":"=외관"});
  await go("di/q-claim");
  await see(cust,"외관","100");
  await go("di/q-yield");
  await see(today,"수입검사","작업검사","자주검사","출하검사");
  expect(errors).toEqual([]);
});
