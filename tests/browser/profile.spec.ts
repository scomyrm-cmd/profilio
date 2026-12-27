import {test, expect, type BrowserContext} from '@playwright/test';
import {encode} from 'next-auth/jwt';
import sharp from 'sharp';
import AxeBuilder from '@axe-core/playwright';
import {OWNER_STUDIO_PATH} from '../../lib/owner';
import type {ProfileEditorState, ProfileFields} from '../../lib/profile-core';

test.skip(process.env.CERTIFICATE_E2E !== '1','Requires isolated local storage and a test-only Auth.js secret.');
test.describe.configure({mode:'serial'});
const origin='http://127.0.0.1:3000';
const endpoint='/api/admin/profile';
async function ownerCookie(context:BrowserContext,id='350811452') {
  const name='authjs.session-token';
  const token=await encode({secret:process.env.AUTH_SECRET!,salt:name,token:{ownerId:id,name:'Test owner'},maxAge:3600});
  await context.addCookies([{name,value:token,url:origin,httpOnly:true,sameSite:'Lax'}]);
}
function values(fields:ProfileFields,revision:string) {
  return {...Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,Array.isArray(value)?value.join('\n'):String(value)])),revision,resetPicture:'false'};
}

test('profile read and write require the owner account',async({request,context})=>{
  expect((await request.get(endpoint)).status()).toBe(401);
  expect((await request.put(endpoint,{multipart:{name:'someone'}})).status()).toBe(401);
  await ownerCookie(context,'999');
  expect((await context.request.get(endpoint)).status()).toBe(401);
});

test('profile details and picture persist, update public pages, and validate every write',async({page,context,browser})=>{
  await ownerCookie(context);
  const initial:ProfileEditorState=await (await context.request.get(endpoint)).json();
  const visitor=await browser.newContext();
  try {
    // Prime the public cache before editing, so the test verifies invalidation.
    expect((await visitor.request.get(origin+'/')).status()).toBe(200);
    await page.goto(OWNER_STUDIO_PATH+'?view=profile');
    await expect(page.getByRole('tab',{name:'Profile settings'})).toHaveAttribute('aria-selected','true');
    await expect(page.getByLabel('Age',{exact:true})).toHaveValue(String(initial.fields.age));
    await page.getByLabel('Full name',{exact:true}).fill('Islam Test Bouya');
    await page.getByLabel('Age',{exact:true}).fill('16');
    await page.getByLabel('About me',{exact:false}).fill('A test biography saved in the owner studio.');
    await page.getByLabel('Instagram username',{exact:true}).fill('profile.test');
    const png=await sharp({create:{width:90,height:60,channels:3,background:'#6780ad'}}).png().toBuffer();
    await page.getByLabel('Profile picture',{exact:true}).setInputFiles({name:'profile.png',mimeType:'image/png',buffer:png});
    await page.getByRole('button',{name:'Save profile',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Profile saved. Your website is updated.');
    await page.reload();
    await expect(page.getByLabel('Age',{exact:true})).toHaveValue('16');
    await expect(page.getByLabel('Full name',{exact:true})).toHaveValue('Islam Test Bouya');
    const saved:ProfileEditorState=await (await context.request.get(endpoint)).json();
    expect(saved.revision).not.toBe(initial.revision);
    expect(saved.imageSrc).toMatch(/^\/api\/profile\/image\//);
    expect(JSON.stringify(saved)).not.toContain('portfolio/profile/pictures/');
    const picture=await visitor.request.get(origin+saved.imageSrc);
    expect(picture.status()).toBe(200);
    expect(picture.headers()['content-type']).toBe('image/webp');
    const metadata=await sharp(await picture.body()).metadata();
    expect(metadata.width).toBe(640); expect(metadata.height).toBe(640); expect(metadata.exif).toBeUndefined();
    const publicPage=await visitor.newPage();
    await publicPage.goto(origin+'/');
    await publicPage.getByRole('button',{name:"I'm a robot",exact:true}).click();
    await expect(publicPage.locator('#hero-title')).toContainText('Islam Test');
    await expect(publicPage.locator('.hero-description')).toContainText('16-year-old');
    await expect(publicPage.locator('.about-copy')).toContainText('16-year-old');
    await expect(publicPage.locator('.about-copy')).toContainText('A test biography saved in the owner studio.');
    await expect(publicPage.locator('.site-footer')).toContainText('Islam Test Bouya');
    await expect(publicPage).toHaveTitle(/Islam Test Bouya/);
    await expect(publicPage.locator('.profile-sticker img')).toHaveAttribute('src',new RegExp(encodeURIComponent(saved.imageSrc)));
    await expect(publicPage.locator('.about-portrait img')).toHaveAttribute('src',new RegExp(encodeURIComponent(saved.imageSrc)));
    await expect(publicPage.getByRole('link',{name:/Instagram/})).toHaveAttribute('href','https://www.instagram.com/profile.test/');
    await expect(publicPage.locator('.owner-menu')).toHaveCount(0);
    expect((await visitor.request.get(origin+'/opengraph-image')).status()).toBe(200);
    const headers={Origin:origin};
    expect((await context.request.put(endpoint,{headers:{Origin:'https://unrelated.example'},multipart:values(saved.fields,saved.revision)})).status()).toBe(403);
    expect((await context.request.put(endpoint,{headers,multipart:values(saved.fields,initial.revision)})).status()).toBe(409);
    expect((await context.request.put(endpoint,{headers,multipart:{...values(saved.fields,saved.revision),age:'-1'}})).status()).toBe(400);
    expect((await context.request.put(endpoint,{headers,multipart:{...values(saved.fields,saved.revision),file:{name:'fake.png',mimeType:'image/png',buffer:Buffer.from('<svg onload="alert(1)"></svg>')}}})).status()).toBe(400);
    expect((await context.request.put(endpoint,{headers,multipart:{...values(saved.fields,saved.revision),file:{name:'not-an-image.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n')}}})).status()).toBe(400);
    expect((await (await context.request.get(endpoint)).json()).revision).toBe(saved.revision);
    await page.getByRole('button',{name:'Use original picture'}).click();
    await page.getByRole('button',{name:'Save profile',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Profile saved');
    expect((await (await context.request.get(endpoint)).json()).imageSrc).toBe('/profile.webp');
    await publicPage.reload();
    await publicPage.getByRole('button',{name:"I'm a robot",exact:true}).click();
    await expect(publicPage.locator('.profile-sticker img')).toHaveAttribute('src',/%2Fprofile.webp/);
    await expect(publicPage.locator('.about-portrait img')).toHaveAttribute('src',/%2Fprofile.webp/);
    expect((await visitor.request.get(origin+saved.imageSrc)).status()).toBe(404);
    await publicPage.close();
  } finally {
    const current:ProfileEditorState=await (await context.request.get(endpoint)).json();
    const restore=await context.request.put(endpoint,{headers:{Origin:origin},multipart:{...values(initial.fields,current.revision),resetPicture:'true'}});
    expect(restore.ok()).toBe(true);
    const restored=await visitor.request.get(origin+'/');
    expect(await restored.text()).toContain(initial.fields.name);
    await visitor.close();
  }
});

test('profile settings support keyboard tabs, accessible forms, and small screens',async({page,context})=>{
  await ownerCookie(context);
  await page.goto(OWNER_STUDIO_PATH);
  await page.getByRole('tab',{name:'Skills & certificates'}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab',{name:'Profile settings'})).toBeFocused();
  await expect(page.getByLabel('Age',{exact:true})).toBeVisible();
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(process.env.REVIEW_DIR&&width===390) await page.screenshot({path:process.env.REVIEW_DIR+'/profile-settings-mobile.png',fullPage:true});
  }
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
});
