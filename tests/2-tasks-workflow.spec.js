// ===== Module 2: Critical workflow - add / edit / complete / delete tasks (DB updates) =====
const { test, expect } = require('@playwright/test');
const { registerUser, loginUI, getToken } = require('./helpers');

test.describe('Task workflow', () => {
  let user;
  test.beforeEach(async ({ page, request }) => {
    user = await registerUser(request);
    await loginUI(page, user);
  });

  test('TC07 - Add a task and verify it is saved in the database', async ({ page, request }) => {
    await page.fill('#title', 'Study for exam');
    await page.fill('#description', 'Chapter 1 to 5');
    await page.click('#addBtn');
    await expect(page.locator('#taskList li')).toHaveCount(1);
    await expect(page.locator('#taskList .title')).toHaveText('Study for exam');

    // Check the database through the API
    const token = await getToken(request, user);
    const res = await request.get('/api/tasks', { headers: { Authorization: 'Bearer ' + token } });
    const tasks = await res.json();
    expect(tasks[0].title).toBe('Study for exam');
    expect(tasks[0].status).toBe('pending');
  });

  test('TC08 - Edit an existing task title', async ({ page }) => {
    await page.fill('#title', 'Old title');
    await page.click('#addBtn');
    await expect(page.locator('#taskList .title')).toHaveText('Old title');
    page.once('dialog', dialog => dialog.accept('New title'));   // answer the prompt box
    await page.click('.editBtn');
    await expect(page.locator('#taskList .title')).toHaveText('New title');
    await page.reload();                                         // still there after reload = saved in DB
    await expect(page.locator('#taskList .title')).toHaveText('New title');
  });

  test('TC09 - Mark a task as done', async ({ page }) => {
    await page.fill('#title', 'Finish report');
    await page.click('#addBtn');
    await page.click('.doneBtn');
    await expect(page.locator('#taskList li')).toHaveClass(/done/);
    await expect(page.locator('.doneBtn')).toHaveText('Undo');
  });

  test('TC10 - Delete a task', async ({ page }) => {
    await page.fill('#title', 'Temporary task');
    await page.click('#addBtn');
    await expect(page.locator('#taskList li')).toHaveCount(1);
    await page.click('.deleteBtn');
    await expect(page.locator('#taskList li')).toHaveCount(0);
  });

  test('TC11 - Full end-to-end flow: add 2 tasks, complete one, delete one, logout, login again', async ({ page }) => {
    await page.fill('#title', 'Task A'); await page.click('#addBtn');
    await expect(page.locator('#taskList li')).toHaveCount(1);   // wait for Task A to be saved
    await page.fill('#title', 'Task B'); await page.click('#addBtn');
    await expect(page.locator('#taskList li')).toHaveCount(2);
    await page.locator('li', { hasText: 'Task A' }).locator('.doneBtn').click();
    await expect(page.locator('li', { hasText: 'Task A' })).toHaveClass(/done/);
    await page.locator('li', { hasText: 'Task B' }).locator('.deleteBtn').click();
    await expect(page.locator('#taskList li')).toHaveCount(1);
    await page.click('#logoutBtn');
    await loginUI(page, user);
    await expect(page.locator('#taskList li')).toHaveCount(1);
    await expect(page.locator('#taskList li')).toHaveClass(/done/);
  });
});