// ===== Module 4: Session-data based testing, unauthorized access, network failures =====
const { test, expect } = require('@playwright/test');
const { registerUser, loginUI, getToken } = require('./helpers');

// ---------- Session data / unauthorized access ----------
test('TC18 - Opening dashboard without logging in redirects to login', async ({ page }) => {
  await page.goto('/dashboard.html');
  await page.waitForURL('**/index.html');
});

test('TC19 - Tampered (fake) session token is rejected and user is sent to login', async ({ page, request }) => {
  const user = await registerUser(request);
  await loginUI(page, user);
  await page.evaluate(() => localStorage.setItem('token', 'fake.token.value'));  // change session data
  await page.reload();
  await page.waitForURL('**/index.html');
});

test('TC20 - API without token returns 401 Unauthorized', async ({ request }) => {
  const res = await request.get('/api/tasks');
  expect(res.status()).toBe(401);
});

test("TC21 - User B cannot edit or delete User A's task", async ({ request }) => {
  const userA = await registerUser(request, 'A');
  const userB = await registerUser(request, 'B');
  const tokenA = await getToken(request, userA);
  const tokenB = await getToken(request, userB);
  const task = await (await request.post('/api/tasks', {
    headers: { Authorization: 'Bearer ' + tokenA }, data: { title: 'A private task' } })).json();

  const edit = await request.put('/api/tasks/' + task.id, {
    headers: { Authorization: 'Bearer ' + tokenB }, data: { title: 'changed by B' } });
  const del = await request.delete('/api/tasks/' + task.id, { headers: { Authorization: 'Bearer ' + tokenB } });
  expect(edit.status()).toBe(404);
  expect(del.status()).toBe(404);
});

// ---------- Network failures (simulated with page.route) ----------
test('TC22 - Network failure during login shows an error message', async ({ page, request }) => {
  const user = await registerUser(request);
  await page.route('**/api/login', route => route.abort());       // cut the network
  await page.goto('/index.html');
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.click('#loginBtn');
  await expect(page.locator('#message')).toHaveText('Network error. Please try again.');
});

test('TC23 - Network failure while adding a task shows an error message', async ({ page, request }) => {
  const user = await registerUser(request);
  await loginUI(page, user);
  await page.route('**/api/tasks', route =>
    route.request().method() === 'POST' ? route.abort() : route.continue());
  await page.fill('#title', 'Will not be saved');
  await page.click('#addBtn');
  await expect(page.locator('#message')).toHaveText('Network error. Please try again.');
});

test('TC24 - Server error (500) while loading tasks shows an error message', async ({ page, request }) => {
  const user = await registerUser(request);
  await page.route('**/api/tasks', route => route.fulfill({ status: 500, body: '{"error":"Server error"}' }));
  await loginUI(page, user);
  await expect(page.locator('#message')).toHaveText('Could not load tasks. Network error.');
});
