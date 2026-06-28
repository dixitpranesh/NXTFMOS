import { test, expect } from '@playwright/test';

test.describe('Authentication (P1 E2E)', () => {
  test('login page renders with accessible form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('unauthenticated users are redirected from dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('register page links to login', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible();
  });
});

test.describe('Project workflow smoke (P1 E2E)', () => {
  test('register, create project, and open workspace', async ({ page }) => {
    const email = `e2e-${Date.now()}@test.fmos.io`;
    await page.goto('/register');
    await page.getByLabel(/organization/i).fill('E2E Test Org');
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/^password$/i).fill('password123');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });

    await page.goto('/projects/new');
    await page.getByLabel(/project name/i).fill('E2E Kitchen Project');
    await page.getByRole('button', { name: /create project/i }).click();

    await expect(page).toHaveURL(/\/workspace\//, { timeout: 15000 });
    await expect(page.getByText(/E2E Kitchen Project/i)).toBeVisible();
  });
});
