// ===== Module 1: User Registration & Authentication (positive + basic negative) =====
const { test, expect } = require('@playwright/test');
const { uniqueEmail, registerUser, loginUI } = require('./helpers');

test('TC01 - New user can register successfully', async ({ page }) => {
  await page.goto('/register.html');
  await page.fill('#name', 'Vini');
  await page.fill('#email', uniqueEmail());
  await page.fill('#password', 'secret123');
  await page.click('#registerBtn');
  await expect(page.locator('#message')).toHaveText(/Registration successful/);
  await page.waitForURL('**/index.html');
});

test('TC02 - Registered user can log in and sees dashboard', async ({ page, request }) => {
  const user = await registerUser(request, 'Alice');
  await loginUI(page, user);
  await expect(page.locator('#welcome')).toHaveText('Welcome, Alice');
});

test('TC03 - Login fails with wrong password', async ({ page, request }) => {
  const user = await registerUser(request);
  await page.goto('/index.html');
  await page.fill('#email', user.email);
  await page.fill('#password', 'wrongpass');
  await page.click('#loginBtn');
  await expect(page.locator('#message')).toHaveText('Invalid email or password');
  await expect(page).toHaveURL(/index.html/);
});

test('TC04 - Registration with an already used email is rejected', async ({ page, request }) => {
  const user = await registerUser(request);
  await page.goto('/register.html');
  await page.fill('#name', 'Duplicate');
  await page.fill('#email', user.email);
  await page.fill('#password', 'secret123');
  await page.click('#registerBtn');
  await expect(page.locator('#message')).toHaveText('Email already registered');
});

test('TC05 - Client-side validation blocks an invalid email', async ({ page }) => {
  await page.goto('/register.html');
  await page.fill('#name', 'Bob');
  await page.fill('#email', 'not-an-email');
  await page.fill('#password', 'secret123');
  await page.click('#registerBtn');
  // Browser blocks the form, so we stay on the page and no message appears
  const valid = await page.$eval('#email', el => el.checkValidity());
  expect(valid).toBe(false);
  await expect(page.locator('#message')).toHaveText('');
});

test('TC06 - User can log out', async ({ page, request }) => {
  const user = await registerUser(request);
  await loginUI(page, user);
  await page.click('#logoutBtn');
  await page.waitForURL('**/index.html');
  const token = await page.evaluate(() => localStorage.getItem('token'));
  expect(token).toBeNull();
});
