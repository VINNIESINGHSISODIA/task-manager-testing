// Small helper functions shared by all test files

// Creates a unique email so tests never clash with each other
function uniqueEmail() {
  return `user${Date.now()}${Math.floor(Math.random() * 1000)}@test.com`;
}

// Registers a user directly through the API (fast setup)
async function registerUser(request, name = 'Test User') {
  const email = uniqueEmail();
  const password = 'secret123';
  await request.post('/api/register', { data: { name, email, password } });
  return { name, email, password };
}

// Logs in through the UI and waits for the dashboard
async function loginUI(page, user) {
  await page.goto('/index.html');
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.click('#loginBtn');
  await page.waitForURL('**/dashboard.html');
}

// Logs in through the API and returns the token
async function getToken(request, user) {
  const res = await request.post('/api/login', { data: { email: user.email, password: user.password } });
  return (await res.json()).token;
}

module.exports = { uniqueEmail, registerUser, loginUI, getToken };
