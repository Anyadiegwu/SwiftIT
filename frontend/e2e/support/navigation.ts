import type { Page } from "@playwright/test";

const desktopBreakpoint = 1024;

export async function openSidebar(page: Page) {
  const viewport = page.viewportSize();
  if (viewport && viewport.width < desktopBreakpoint) {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
}
