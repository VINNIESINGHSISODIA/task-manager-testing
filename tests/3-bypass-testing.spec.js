// ===== Module 3: Bypass testing (client-side validation is skipped) =====
// Idea: the browser form has rules (required, type=email, minlength, maxlength).
// An attacker can skip these rules. The SERVER must still reject bad input.
// We bypass in two ways:  (a) remove the HTML rules from the page,
//                         (b) send the request directly to the API.
const { test, expect } = require('@playwright/test');
const { uniqueEmail, registerUser, loginUI, getToken } = require('./helpers');

test('TC12 - Bypass "type=email": server rejects invalid email', async ({ page }) => {
  await page.goto('/register.html');
  await page.$eval('#email', el => el.type = 'text');          // remove email check
  await page.fill('#name', 'Hacker');
  await page.fill('#email', 'not-an-email');
  await page.fill('#password', 'secret123');
  await page.click('#registerBtn');
  await expect(page.locator('#message')).toHaveText('Valid email is required');
});

test('TC13 - Bypass "minlength": server rejects short password', async ({ page }) => {
  await page.goto('/register.html');
  await page.$eval('#password', el => el.removeAttribute('minlength'));
  await page.fill('#name', 'Hacker');
  await page.fill('#email', uniqueEmail());
  await page.fill('#password', '123');
  await page.click('#registerBtn');
  await expect(page.locator('#message')).toHaveText('Password must be at least 6 characters');
});

test('TC14 - Bypass "required": server rejects empty task title', async ({ page, request }) => {
  const user = await registerUser(request);
  await loginUI(page, user);
  await page.$eval('#title', el => el.removeAttribute('required'));
  await page.fill('#title', '   ');                               // only spaces
  await page.click('#addBtn');
  await expect(page.locator('#message')).toHaveText('Title is required');
  await expect(page.locator('#taskList li')).toHaveCount(0);
});

test('TC15 - Direct API call: register with empty name is rejected', async ({ request }) => {
  const res = await request.post('/api/register', { data: { name: '', email: uniqueEmail(), password: 'secret123' } });
  expect(res.status()).toBe(400);
});

test('TC16 - Direct API call: invalid task status is rejected', async ({ request }) => {
  const user = await registerUser(request);
  const token = await getToken(request, user);
  const headers = { Authorization: 'Bearer ' + token };
  const created = await (await request.post('/api/tasks', { headers, data: { title: 'T' } })).json();
  const res = await request.put('/api/tasks/' + created.id, { headers, data: { status: 'hacked' } });
  expect(res.status()).toBe(400);
});

test('TC17 - Bypass "maxlength=100": server should reject a 500-character title', async ({ page, request }) => {
  const user = await registerUser(request);
  await loginUI(page, user);
  await page.$eval('#title', el => el.removeAttribute('maxlength'));
  await page.fill('#title', 'A'.repeat(500));
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url().includes('/api/tasks') && r.request().method() === 'POST'),
    page.click('#addBtn'),
  ]);
  // Expected: server refuses the long title with 400 Bad Request.
  // (This test FAILS -> see bug report BUG-01: server returns 201 and saves it)
  expect(response.status()).toBe(400);
});
