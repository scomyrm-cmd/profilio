import {test, expect, type BrowserContext} from '@playwright/test';
import {encode} from 'next-auth/jwt';
import sharp from 'sharp';
import AxeBuilder from '@axe-core/playwright';
import {OWNER_STUDIO_PATH} from '../../lib/owner';

test.skip(process.env.CERTIFICATE_E2E !== '1', 'Requires isolated local Blob emulator and a test-only Auth.js secret.');
test.describe.configure({mode: 'serial'});
async function ownerCookie(context: BrowserContext, id = '350811452') {
  const name = 'authjs.session-token';
  const token = await encode({secret: process.env.AUTH_SECRET!, salt: name, token: {ownerId: id, name: 'Test owner'}, maxAge: 3600});
  await context.addCookies([{name, value: token, url: 'http://127.0.0.1:3000', httpOnly: true, sameSite: 'Lax'}]);
}
const endpoint = '/api/admin/credentials';
const fields = {kind:'certificate', title:'E2E learning certificate', issuer:'IBM', date:'2026-12', description:'A test-only entry in isolated storage.', url:'https://example.com/credential', published:'false'};

test('anonymous and non-owner visitors cannot reach any management action', async ({page, request, context}) => {
  expect((await request.get('/admin')).status()).toBe(404);
  await page.goto(OWNER_STUDIO_PATH);
  await expect(page.getByRole('button', {name:/Continue with GitHub/})).toBeVisible();
  await expect(page.getByTestId('entry-gate')).toHaveCount(0);
  await expect(page.locator('.music-dock')).toHaveCount(0);
  expect((await request.get(endpoint)).status()).toBe(401);
  expect((await request.post(endpoint, {multipart:fields})).status()).toBe(401);
  await ownerCookie(context, '999');
  expect((await context.request.get('/api/owner')).status()).toBe(200);
  expect((await (await context.request.get('/api/owner')).json()).owner).toBe(false);
  expect((await context.request.get(endpoint)).status()).toBe(401);
  await context.clearCookies();
  const csrf = await (await context.request.get('/api/auth/csrf')).json();
  const signIn = await context.request.post('/api/auth/signin/github', {form:{csrfToken:csrf.csrfToken, callbackUrl:OWNER_STUDIO_PATH}, headers:{'X-Auth-Return-Redirect':'1'}, maxRedirects:0});
  const authorization = new URL((await signIn.json()).url);
  expect(authorization.origin).toBe('https://github.com');
  expect(authorization.searchParams.get('scope')).toBe('read:user');
  expect(authorization.searchParams.get('state')).toBeTruthy();
  expect(authorization.searchParams.get('code_challenge_method')).toBe('S256');
});

test('owner can save private drafts, publish, edit, and remove entries with persistent files', async ({page, context, browser}) => {
  await ownerCookie(context);
  await page.goto(OWNER_STUDIO_PATH);
  await expect(page.getByRole('button', {name:'＋ Add an entry'})).toBeVisible();
  await page.getByRole('button', {name:'＋ Add an entry'}).click();
  await expect(page.getByLabel('Title', {exact:true})).toBeFocused();
  await page.getByLabel('Title', {exact:true}).fill(fields.title);
  await page.getByLabel('Issuer / learning source').fill('IBM');
  await page.getByLabel('Certificate file').setInputFiles({name:'certificate.pdf', mimeType:'application/pdf', buffer:Buffer.from('%PDF-1.4\nTest document for isolated tests.\n%%EOF')});
  await page.getByRole('button', {name:'Save entry'}).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
  const initial = (await (await context.request.get(endpoint)).json()).items[0];
  expect(initial.published).toBe(false);
  expect((await context.request.get(`/api/credentials/${initial.id}/file`)).status()).toBe(200);
  const visitor = await browser.newContext();
  expect((await (await visitor.request.get('http://127.0.0.1:3000/api/credentials')).json()).items).toEqual([]);
  expect((await visitor.request.get(`http://127.0.0.1:3000/api/credentials/${initial.id}/file`)).status()).toBe(404);
  await page.reload();
  await expect(page.locator('.admin-entry')).toContainText(fields.title);
  await page.locator('.admin-entry').getByRole('button', {name:'Edit'}).click();
  await page.getByLabel('Show on my portfolio').check();
  await page.getByRole('button', {name:'Save entry'}).click();
  await expect(page.getByRole('status')).toContainText('now on your portfolio');
  const publicItems = (await (await visitor.request.get('http://127.0.0.1:3000/api/credentials')).json()).items;
  expect(publicItems[0].title).toBe(fields.title);
  expect(publicItems[0].file).toBeUndefined();
  const file = await visitor.request.get(`http://127.0.0.1:3000/api/credentials/${initial.id}/file`);
  expect(file.headers()['content-disposition']).toContain('attachment');
  expect(file.headers()['cache-control']).toContain('no-store');
  expect((await context.request.put(`${endpoint}/${initial.id}`, {headers:{Origin:'https://another-site.example'}, multipart:fields})).status()).toBe(403);
  expect((await context.request.put(`${endpoint}/${initial.id}`, {headers:{Origin:'http://127.0.0.1:3000'}, multipart:{...fields,revision:initial.updatedAt}})).status()).toBe(409);
  await page.goto('/');
  await page.getByRole('button', {name:"I'm a robot", exact:true}).click();
  await expect(page.locator('.owner-menu')).toBeVisible();
  await expect(page.locator('.credential-row')).toContainText(fields.title);
  await page.goto(OWNER_STUDIO_PATH);
  await page.locator('.admin-entry').getByRole('button', {name:'Edit'}).click();
  await page.getByLabel('Show on my portfolio').uncheck();
  await page.getByRole('button', {name:'Save entry'}).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
  expect((await visitor.request.get(`http://127.0.0.1:3000/api/credentials/${initial.id}/file`)).status()).toBe(404);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name:`Remove ${fields.title}`}).click();
  await expect(page.getByRole('status')).toContainText('Entry removed');
  await page.getByRole('button', {name:'Sign out'}).click();
  await expect(page.getByRole('button', {name:/Continue with GitHub/})).toBeVisible();
  expect((await (await context.request.get('/api/owner')).json()).owner).toBe(false);
  await visitor.close();
});

test('uploads reject disguised content and over-limit bodies; real images are re-encoded', async ({context}) => {
  await ownerCookie(context);
  const headers = {Origin:'http://127.0.0.1:3000'};
  const forged = await context.request.post(endpoint, {headers,multipart:{...fields,url:'',file:{name:'fake.png',mimeType:'image/png',buffer:Buffer.from('<svg onload="alert(1)"></svg>')}}});
  expect(forged.status()).toBe(400);
  const huge = await context.request.post(endpoint, {headers,multipart:{...fields,file:{name:'large.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(3*1024*1024+100000)}}});
  expect(huge.status()).toBe(413);
  const png = await sharp({create:{width:30,height:20,channels:3,background:'#446688'}}).png().toBuffer();
  const response = await context.request.post(endpoint,{headers,multipart:{...fields,file:{name:'image.png',mimeType:'image/png',buffer:png}}});
  expect(response.status()).toBe(201);
  const {item} = await response.json();
  expect(item.file.type).toBe('image/webp');
  const bytes = await (await context.request.get(`/api/credentials/${item.id}/file`)).body();
  expect((await sharp(bytes).metadata()).format).toBe('webp');
  expect((await context.request.delete(`${endpoint}/${item.id}`, {headers:{...headers,'If-Match':item.updatedAt}})).status()).toBe(204);
});

test('the studio and forms work on small phones, tablets, and desktop with accessible labels', async ({page,context}) => {
  await ownerCookie(context);
  await page.goto(OWNER_STUDIO_PATH);
  await page.getByRole('button', {name:'＋ Add an entry'}).click();
  await page.getByLabel('Entry type').selectOption('skill');
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.REVIEW_DIR && width===390) await page.screenshot({path:`${process.env.REVIEW_DIR}/owner-studio-mobile.png`,fullPage:true});
  }
  const audit = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
  await page.getByLabel('Title', {exact:true}).fill('Learning with Claude');
  await page.getByLabel('Issuer / learning source').fill('Anthropic / Claude');
  await page.getByRole('button',{name:'Save entry'}).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
});
