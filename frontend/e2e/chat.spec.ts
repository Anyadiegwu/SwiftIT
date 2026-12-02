import { expect, test } from "@playwright/test";
import {
  addSessionCookie,
  assistantReply,
  markdownUserMessage,
  mockApi,
  seededProfile,
  seedMarkdownSession,
  seedSession,
} from "./support/mock-api";
import { openSidebar } from "./support/navigation";

test.beforeEach(async ({ page, context, baseURL }) => {
  await mockApi(page, {
    signedIn: true,
    onboardingCompleted: true,
    profile: seededProfile,
    sessions: [seedSession(), seedMarkdownSession()],
  });
  await addSessionCookie(context, baseURL ?? "http://localhost:3100");
});

test("starts a new chat and shows it in the history", async ({ page }) => {
  await page.goto("/chat");
  await page.getByLabel("Message").fill("Help me prepare for an interview");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page).toHaveURL(/\/chat\/session-/);
  await expect(page.getByText(assistantReply)).toBeVisible();

  await openSidebar(page);
  await expect(
    page.getByRole("link", { name: "Help me prepare for an interview" }),
  ).toBeVisible();
});

test("opens a past conversation from the history", async ({ page }) => {
  await page.goto("/chat");
  await openSidebar(page);
  await page
    .getByRole("link", { name: "Resume review for backend roles" })
    .click();
  await expect(
    page.getByText("Can you review my resume for backend roles?"),
  ).toBeVisible();
  await expect(
    page.getByText("Yes. Share the roles you are targeting first."),
  ).toBeVisible();
});

test("continues an existing conversation", async ({ page }) => {
  await page.goto("/chat/session-seed");
  await page.getByLabel("Message").fill("I want Python roles in Abuja");
  await page.getByLabel("Message").press("Enter");
  await expect(page.getByText("I want Python roles in Abuja")).toBeVisible();
  await expect(page.getByText(assistantReply)).toBeVisible();
});

test("renders assistant Markdown safely and responsively", async ({ page }) => {
  await page.goto("/chat/session-markdown");

  await expect(
    page.getByRole("heading", { name: "Application plan" }),
  ).toBeVisible();
  await expect(
    page.getByText("two priorities", { exact: true }),
  ).toHaveJSProperty("tagName", "STRONG");
  await expect(page.getByText("each answer", { exact: true })).toHaveJSProperty(
    "tagName",
    "EM",
  );
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.locator("pre code")).toContainText(
    "A very long example line",
  );

  const guide = page.getByRole("link", { name: /the interview guide/ });
  await expect(guide).toHaveAttribute("href", "https://example.com/guide");
  await expect(guide).toHaveAttribute("target", "_blank");
  await expect(guide).toHaveAttribute("rel", /noopener/);
  await expect(guide).toHaveAttribute("rel", /noreferrer/);
  await expect(page.getByRole("link", { name: "support" })).toHaveAttribute(
    "href",
    "mailto:help@example.com",
  );
  await expect(page.getByText("Unsafe link", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Unsafe link", { exact: true }),
  ).not.toHaveAttribute("href");

  await expect(page.locator("img[src*='tracker']")).toHaveCount(0);
  expect(await page.evaluate(() => "markdownExecuted" in window)).toBe(false);
  await expect(
    page.getByText(markdownUserMessage, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(markdownUserMessage, { exact: true }).locator("strong"),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test("edits the profile from the sidebar", async ({ page }) => {
  await page.goto("/chat");
  await openSidebar(page);
  await page.getByRole("link", { name: "Edit profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Obi");
  await page
    .getByLabel("Professional headline")
    .fill("Senior backend engineer");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved")).toBeVisible();
});

test("signs out and returns to the sign-in screen", async ({ page }) => {
  await page.goto("/chat");
  await openSidebar(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});
