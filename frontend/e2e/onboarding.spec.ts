import { expect, test } from "@playwright/test";
import { addSessionCookie, mockApi } from "./support/mock-api";

const cv = {
  name: "ada-cv.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.7 test CV"),
};

test.beforeEach(async ({ page, context, baseURL }) => {
  await mockApi(page, { signedIn: true, onboardingCompleted: false });
  await addSessionCookie(context, baseURL ?? "http://localhost:3100");
});

test("starts with CV import and allows manual entry", async ({ page }) => {
  await page.goto("/onboarding");

  await expect(
    page.getByRole("heading", { name: "Start with your CV" }),
  ).toBeVisible();
  await expect(page.getByText("not saved to your profile")).toBeVisible();
  await page.getByRole("button", { name: "Enter details manually" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your details" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("");
});

test("imports CV facts for review without guessing preferences", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page.getByLabel("CV (PDF or DOCX, up to 5 MB)").setInputFiles(cv);
  await page.getByRole("button", { name: "Use this CV" }).click();

  await expect(
    page.getByRole("heading", { name: "Review your details" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Obi");
  await expect(page.getByLabel("Professional headline")).toHaveValue(
    "Backend engineer",
  );
  await page
    .getByLabel("Professional headline")
    .fill("Senior backend engineer");
  await page.getByRole("button", { name: "Confirm and continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Review experience and education" }),
  ).toBeVisible();
  await expect(page.getByRole("group", { name: "Role 1" })).toBeVisible();
  await expect(page.getByLabel("Company")).toHaveValue("Acme Labs");
  await expect(page.getByRole("group", { name: "Education 1" })).toBeVisible();
  await page.getByRole("button", { name: "Confirm and continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Review your skills" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove Python" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm and continue" }).click();

  await expect(
    page.getByRole("heading", { name: "Job preferences" }),
  ).toBeVisible();
  await expect(page.getByLabel("Roles you want")).toHaveValue("");
  await expect(page.getByLabel("Locations you would work from")).toHaveValue(
    "",
  );
  await expect(page.getByLabel("Remote")).not.toBeChecked();

  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Professional headline")).toHaveValue(
    "Senior backend engineer",
  );
});

test("completes onboarding after CV review", async ({ page }) => {
  await page.goto("/onboarding");
  await page.getByLabel("CV (PDF or DOCX, up to 5 MB)").setInputFiles(cv);
  await page.getByRole("button", { name: "Use this CV" }).click();
  await page.getByRole("button", { name: "Confirm and continue" }).click();
  await page.getByRole("button", { name: "Confirm and continue" }).click();
  await page.getByRole("button", { name: "Confirm and continue" }).click();

  await page.getByLabel("Roles you want").fill("Backend engineer");
  await page.getByLabel("Roles you want").press("Enter");
  await page.getByLabel("Locations you would work from").fill("Abuja");
  await page.getByLabel("Locations you would work from").press("Enter");
  await page.getByLabel("Remote").check();
  await page.getByRole("button", { name: "Finish setup" }).click();

  await expect(page).toHaveURL(/\/chat$/);
});

test("falls back to manual entry when CV analysis fails", async ({
  page,
  context,
  baseURL,
}) => {
  await mockApi(page, {
    signedIn: true,
    onboardingCompleted: false,
    resumeAnalysisFails: true,
  });
  await addSessionCookie(context, baseURL ?? "http://localhost:3100");
  await page.goto("/onboarding");
  await page.getByLabel("CV (PDF or DOCX, up to 5 MB)").setInputFiles(cv);
  await page.getByRole("button", { name: "Use this CV" }).click();

  await expect(page.getByText(/could not read enough text/)).toBeVisible();
  await page.getByRole("button", { name: "Enter details manually" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your details" }),
  ).toBeVisible();
});
