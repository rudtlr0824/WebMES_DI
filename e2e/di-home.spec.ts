import { expect, test } from "@playwright/test";

test("안산공장 홈, 설비 사진, 예시 대시보드와 업무 바로가기", async ({page,request,baseURL},info)=>{
  test.skip(baseURL!=="http://127.0.0.1:8895","격리된 시험 DB 전용");
  expect(await (await request.get("/__di_preview")).text()).toBe("di-in-memory");
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/home");
  const overview=page.locator(".factory-main");
  const toggle=page.getByRole("switch",{name:"종합 대시보드"});
  await expect(toggle).toHaveAttribute("aria-checked","false");
  await expect(page.locator(".home-ribbon")).toHaveCount(0);
  await expect(page.locator(".factory-links button")).toHaveCount(6);
  await expect(page.locator(".factory-gallery button")).toHaveCount(5);
  await expect.poll(()=>page.locator(".factory img:visible").evaluateAll(images=>images.filter(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0).length)).toBe(7);
  for(const [width,height] of [[1920,1080],[1600,900],[1280,720],[960,720],[640,730]]){
    await page.setViewportSize({width,height});
    await expect(overview).toBeVisible();
    expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.clientHeight>280)).toBeTruthy();
    const site=page.locator(".factory-site");
    expect(await site.evaluate((el:HTMLImageElement)=> el.clientWidth<=el.naturalWidth && el.clientHeight<=el.naturalHeight)).toBeTruthy();
    const visibleBottom=await site.evaluate(el=>{
      const photo=el.getBoundingClientRect();
      return (el.parentElement!.getBoundingClientRect().bottom-photo.top)/photo.height;
    });
    expect(visibleBottom).toBeLessThan(304/374);
    await page.screenshot({path:info.outputPath("home-"+width+".png")});
  }
  await page.setViewportSize({width:1600,height:900});
  for(const button of await page.locator(".factory-gallery button").all()){
    await button.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked","true");
  await expect(page.getByText("예시 데이터",{exact:true})).toBeVisible();
  await expect(page.locator(".home-ribbon")).toBeVisible();
  await toggle.click();
  await expect(overview).toBeVisible();
  await page.getByRole("navigation",{name:"업무 바로가기"}).getByRole("button",{name:"수주등록(대일)",exact:true}).click();
  await expect(page).toHaveURL(/\/di\/sales-order$/);
  await expect(page.locator(".di-sales")).toContainText("수주 목록");
  expect(errors).toEqual([]);
});
