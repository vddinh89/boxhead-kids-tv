import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import sirv from 'sirv';

const browser = await chromium.launch({channel:'chrome'});
const server = createServer(sirv('docs'));
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const urls = [base + '/tv/index.html'];
  if (process.argv.includes('--webos')) urls.push(pathToFileURL('output/webos/app/index.html').href);
  for (const url of urls) {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const press = key => page.keyboard.press(key);
    const see = text => page.getByText(text,{exact:false}).first().waitFor();
    async function finish(part) {
      await page.waitForFunction(p => {
        const v = document.querySelector('video');
        return v.currentSrc.endsWith(p+'.mp4') && !v.paused && v.currentTime > 0;
      },part);
      await page.locator('video').evaluate(v => { v.currentTime = v.duration - 0.15; });
    }
    await page.goto(url);
    await see('Xem ngay');
    await press('ArrowRight');
    await see('Sắp ra mắt');
    await press('ArrowLeft');
    await press('Enter');
    await press('Enter');
    await see('Tiếp tục');
    await press('Enter');
    await finish('intro');
    await see('Bé chọn');
    await press('ArrowRight');
    await press('Enter');
    await finish('branch_b');
    await see('Chọn lại');
    await press('Enter');
    await press('1');
    await finish('branch_a');
    await see('SIÊU SAO');
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:461})));
    await see('★ 1 / 15');
    await page.reload();
    await see('★ 1 / 15');
    await press('ArrowUp');
    await press('Enter');
    await press('ArrowRight');
    await press('Enter');
    await see('★ 0 / 15');
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('boxhead-v1'));
      data.elapsed = 1200000;
      localStorage.setItem('boxhead-v1',JSON.stringify(data));
    });
    await page.reload();
    await see('Xem ngay');
    await press('Enter');
    await see('Đến giờ nghỉ');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed',url);
  }
} finally {
  server.close();
  await browser.close();
}
