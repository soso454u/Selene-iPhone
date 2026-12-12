// 以矢量半身和像素头像比较两种取景，并附上跑酷与食堂的实际画面。
const {chromium} = require('playwright-core');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

async function screenshots(browser) {
  const width=360, height=680;
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4000);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../preview.html')).href);
  const shots=[];
  const tap=selector=>page.locator(selector).first().tap();
  const capture=async()=>{
    await page.waitForTimeout(260);
    shots.push('data:image/png;base64,'+(await page.screenshot()).toString('base64'));
  };
  await tap('#launchAvatar');
  await tap('#amMoon');
  await capture();
  await tap('#amAvatarBox');
  await tap('#amSea');
  await capture();
  await tap('#aaBackBtn');
  await tap('#launchArcade');
  await page.evaluate(()=>SeleneGameCenter.openGame('subway-runner'));
  await tap('#srStartBtn');
  await page.waitForTimeout(900);
  await capture();
  await page.reload();
  await tap('#launchKitchen');
  await capture();
  const sheet=await browser.newPage({viewport:{width:width*shots.length,height}});
  await sheet.evaluate(async sources=>{
    document.body.style='margin:0;display:flex';
    for(const src of sources){
      const image=new Image();image.src=src;await image.decode();document.body.append(image);
    }
  },shots);
  await sheet.screenshot({path:path.join(__dirname,'preview.png')});
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {await screenshots(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
