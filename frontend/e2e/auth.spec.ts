import { expect, test } from "@playwright/test";
import { mockApi, takenEmail, validPassword } from "./support/mock-api";

test("redirects visitors without a session to sign in", async ({ page }) => {
  await page.goto("/chat");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("shows validation errors on an empty sign-up form", async ({ page }) => {
  await mockApi(page);
  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters")).toBeVisible();
  await expect(page.getByText("Confirm your password")).toBeVisible();
});

test("uses one border when an input is focused", async ({ page }) => {
  await page.goto("/sign-up");
  const email = page.getByLabel("Email");

  await email.focus();

  await expect(email).toHaveCSS("outline-style", "none");
  await expect(email.locator("..")).toHaveClass(/focus-within:border-2/);
  await expect(email.locator("..")).toHaveCSS(
    "border-color",
    "rgb(245, 165, 36)",
  );
});

test("toggles sign-up password visibility independently", async ({ page }) => {
  await page.goto("/sign-up");
  const password = page.getByLabel("Password", { exact: true });
  const confirmPassword = page.getByLabel("Confirm password", { exact: true });

  await password.fill(validPassword);
  await confirmPassword.fill(validPassword);
  await expect(password).toHaveAttribute("type", "password");
  await expect(confirmPassword).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue(validPassword);
  await expect(
    page.getByRole("button", { name: "Hide password" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(confirmPassword).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: "Show confirm password" }).click();
  await expect(confirmPassword).toHaveAttribute("type", "text");
  await expect(confirmPassword).toHaveValue(validPassword);
});

test("rejects mismatched passwords on sign-up", async ({ page }) => {
  await mockApi(page);
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill(validPassword);
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("different-password1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
});

test("shows the server message when the email is already registered", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(takenEmail);
  await page.getByLabel("Password", { exact: true }).fill(validPassword);
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill(validPassword);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("An account with this email already exists"),
  ).toBeVisible();
});

test("sends new accounts to onboarding", async ({ page }) => {
  await mockApi(page);
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill(validPassword);
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill(validPassword);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(
    page.getByRole("heading", { name: "Start with your CV" }),
  ).toBeVisible();
});

test("shows an error for wrong credentials", async ({ page }) => {
  await mockApi(page);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is incorrect")).toBeVisible();
});

test("toggles sign-in password visibility", async ({ page }) => {
  await page.goto("/sign-in");
  const password = page.getByLabel("Password", { exact: true });

  await password.fill(validPassword);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue(validPassword);

  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("signs in an onboarded user into the chat workspace", async ({ page }) => {
  await mockApi(page, { onboardingCompleted: true });
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill(validPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/chat$/);
  await expect(
    page.getByRole("heading", { name: "What are you applying for?" }),
  ).toBeVisible();
});
