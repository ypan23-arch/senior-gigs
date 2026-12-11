import {chromium} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import assert from 'node:assert/strict';
const names=['black','yellow'];const colors=[[0,0,0],[255,185,0]];let alpha;
for(let n=0;n<2;n++){
 const p=`public/brand/senior-gigs-logo-${names[n]}.png`;const meta=await sharp(p).metadata();assert.equal(meta.width,2000);assert.equal(meta.height,2000);assert.ok(meta.hasAlpha);
 const data=await sharp(p).raw().toBuffer();const current=await sharp(p).extractChannel('alpha').raw().toBuffer();if(alpha)assert.ok(alpha.equals(current));alpha=current;
 let opaque=0,transparent=0;for(let i=0;i<data.length;i+=4){if(data[i+3]===255){opaque++;assert.deepEqual(Array.from(data.subarray(i,i+3)),colors[n]);}if(data[i+3]===0)transparent++;}assert.ok(opaque>500000&&transparent>2000000);console.log(names[n],meta.width,meta.height,'exact color/transparent background/identical geometry passed');
}
const browser=await chromium.launch({channel:'msedge',headless:true});
try{const page=await browser.newPage({viewport:{width:960,height:580}});const images=await Promise.all(names.map(async n=>(await readFile(`public/brand/senior-gigs-logo-${n}.png`)).toString('base64')));await page.setContent(`<body style="margin:0;display:flex;font:16px Arial"><section style="width:480px;height:580px;background:#f7f8f5;text-align:center"><img src="data:image/png;base64,${images[0]}" width="460"><p style="letter-spacing:3px">BLACK · #000000</p><img src="data:image/png;base64,${images[0]}" width="40"></section><section style="width:480px;height:580px;background:#252923;text-align:center;color:#ffb900"><img src="data:image/png;base64,${images[1]}" width="460"><p style="letter-spacing:3px">YELLOW · #FFB900</p><img src="data:image/png;base64,${images[1]}" width="40"></section></body>`);await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await page.screenshot({path:'../output/senior-gigs-logo-preview.png'});}finally{await browser.close()}
