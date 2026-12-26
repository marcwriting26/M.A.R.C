import { test, expect, type Page, type Route } from "@playwright/test";

// Every Supabase request is intercepted. These tests exercise the actual browser
// and SDK against synthetic responses; they never create live users or sessions.
const origin = "https://jcldtlprgjxwmggesmmg.supabase.co";
const studentId = "11111111-1111-4111-8111-111111111111";
const ownerId = "22222222-2222-4222-8222-222222222222";
const courseId = "33333333-3333-4333-8333-333333333333";
const lessonId = "44444444-4444-4444-8444-444444444444";
const factorId = "55555555-5555-4555-8555-555555555555";
const sessionId = "66666666-6666-4666-8666-666666666666";
const jwt = (id: string, aal = "aal1") => {
  const encode = (x: unknown) =>
    Buffer.from(JSON.stringify(x)).toString("base64url");
  return (
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({
      sub: id,
      role: "authenticated",
      aal,
      amr: [
        {
          method: aal === "aal2" ? "totp" : "password",
          timestamp: Math.floor(Date.now() / 1000),
        },
      ],
      session_id: sessionId,
      exp: Math.floor(Date.now() / 1000) + 3600,
    }) +
    "." +
    Buffer.from("mock-only-signature").toString("base64url")
  );
};
type Options = {
  owner?: boolean;
  active?: boolean;
  aal?: "aal1" | "aal2";
  verifiedFactor?: boolean;
  allowOwner?: boolean;
  failLogin?: boolean;
};

async function setup(page: Page, options: Options = {}) {
  const id = options.owner ? ownerId : studentId;
  let aal = options.aal || "aal1";
  let active = options.active ?? true;
  let allowed = options.allowOwner ?? true;
  let available = true;
  let completed = false;
  let passwordSaves = 0;
  const calls: string[] = [];
  const recoveryRedirects: (string | null)[] = [];
  const writes: { action: string; input: Record<string, unknown> }[] = [];
  const user = () => ({
    id,
    aud: "authenticated",
    role: "authenticated",
    email: "test-user@example.invalid",
    email_confirmed_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    app_metadata: {},
    user_metadata: {},
    is_anonymous: false,
    factors: options.verifiedFactor
      ? [
          {
            id: factorId,
            factor_type: "totp",
            status: "verified",
            friendly_name: "Test factor",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]
      : [],
  });
  const session = () => ({
    access_token: jwt(id, aal),
    refresh_token: "synthetic-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: user(),
  });
  const body = (route: Route) =>
    route.request().postDataJSON() as Record<string, unknown>;
  const json = (route: Route, data: unknown, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,POST,PUT,PATCH,OPTIONS",
      },
    });
  await page.route(origin + "/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    calls.push(method + " " + path);
    if (method === "OPTIONS") return json(route, {});
    if (path === "/auth/v1/token") {
      if (options.failLogin)
        return json(
          route,
          { code: "invalid_credentials", message: "Invalid login credentials" },
          400,
        );
      return json(route, session());
    }
    if (path === "/auth/v1/user") {
      if (method === "PUT") passwordSaves++;
      if (route.request().headers()["authorization"]?.includes("invalid-token"))
        return json(route, { code: "bad_jwt", message: "Invalid JWT" }, 401);
      return json(route, user());
    }
    if (path === "/auth/v1/recover") {
      recoveryRedirects.push(url.searchParams.get("redirect_to"));
      return json(route, {});
    }
    if (path === "/auth/v1/logout")
      return route.fulfill({
        status: 204,
        headers: { "access-control-allow-origin": "*" },
      });
    if (path.endsWith("/challenge"))
      return json(route, {
        id: "synthetic-challenge",
        expires_at: Math.floor(Date.now() / 1000) + 300,
      });
    if (path.endsWith("/verify")) {
      aal = "aal2";
      return json(route, session());
    }
    if (path === "/rest/v1/profiles")
      return json(route, [
        {
          id,
          display_name: options.owner ? "Test Owner" : "Test Student",
          active,
        },
      ]);
    if (path === "/rest/v1/owners")
      return json(route, options.owner ? [{ user_id: id }] : []);
    if (path === "/rest/v1/courses")
      return json(
        route,
        available
          ? [
              {
                id: courseId,
                title: "Mock writing course",
                description: "Synthetic lesson content",
                published: true,
              },
            ]
          : [],
      );
    if (path === "/rest/v1/lessons")
      return json(
        route,
        available
          ? [
              {
                id: lessonId,
                course_id: courseId,
                title: "Mock lesson",
                position: 0,
                published: true,
              },
            ]
          : [],
      );
    if (path === "/rest/v1/lesson_progress") {
      if (method === "POST" || method === "PATCH") {
        completed = true;
        return json(route, [{ lesson_id: lessonId }], 201);
      }
      return json(
        route,
        available && completed
          ? [{ user_id: id, lesson_id: lessonId, completed: true }]
          : [],
      );
    }
    if (path === "/rest/v1/rpc/marc_owner_action") {
      if (!allowed)
        return json(
          route,
          { code: "42501", message: "Owner authorization required" },
          403,
        );
      const request = body(route);
      if (request.p_action === "list")
        return json(route, {
          students: [
            {
              id: studentId,
              email: "student@example.invalid",
              display_name: "Test Student",
              active: false,
              confirmed: true,
              provisioned: false,
            },
          ],
          courses: [],
          lessons: [],
          enrollments: [],
          audit: [],
          limited: false,
        });
      writes.push({
        action: String(request.p_action),
        input: request.p_input as Record<string, unknown>,
      });
      return json(route, { id: courseId });
    }
    throw new Error("Unexpected mock API request: " + method + " " + path);
  });
  // No external network access from this test.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4173" || url.origin === origin)
      return route.fallback();
    return route.abort();
  });
  return {
    calls,
    writes,
    recoveryRedirects,
    account: session,
    activate: () => {
      active = true;
    },
    revoke: () => {
      available = false;
    },
    denyOwner: () => {
      allowed = false;
    },
    passwordSaves: () => passwordSaves,
  };
}
async function login(page: Page) {
  await page.getByLabel("Email address").fill("test-user@example.invalid");
  await page
    .getByLabel("Password", { exact: true })
    .fill("synthetic-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
test("anonymous access is closed and fictional preview never requests owner data", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your next chapter awaits." }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /sign up/i })).toHaveCount(0);
  await page.getByText("Take a look around", { exact: true }).click();
  await page
    .getByRole("button", { name: "Explore the fictional preview" })
    .click();
  await page.getByRole("button", { name: "Explore owner preview" }).click();
  await expect(page.getByText("DEVELOPMENT PREVIEW")).toBeVisible();
  expect(state.calls.some((p) => p.includes("/rest/v1/"))).toBe(false);
});
test("failed login shows a generic error", async ({ page }) => {
  await setup(page, { failLogin: true });
  await page.goto("/");
  await login(page);
  await expect(page.getByRole("alert")).toContainText("Sign-in failed");
  await expect(
    page.getByRole("navigation", { name: "Owner navigation" }),
  ).toHaveCount(0);
});
test("unapproved verified student waits for approval", async ({ page }) => {
  const state = await setup(page, { active: false });
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Awaiting course access" }),
  ).toBeVisible();
  expect(state.calls.some((p) => p.includes("/rest/v1/courses"))).toBe(false);
  state.activate();
  await page.getByRole("button", { name: "Check approval" }).click();
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
});
test("approved student sees granted course, saves progress and loses access on refresh", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open course" }).click();
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(
    page.getByRole("button", { name: "Completed", exact: true }),
  ).toBeDisabled();
  state.revoke();
  await page.getByRole("button", { name: "Refresh access" }).click();
  await expect(
    page.getByRole("heading", { name: "No available courses" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mock lesson" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Your next chapter awaits." }),
  ).toBeVisible();
});
test("owner with only password authentication is denied the dashboard", async ({
  page,
}) => {
  const state = await setup(page, { owner: true, verifiedFactor: true });
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Secure owner access" }),
  ).toBeVisible();
  expect(state.calls.some((p) => p.includes("marc_owner_action"))).toBe(false);
  await expect(
    page.getByRole("navigation", { name: "Owner navigation" }),
  ).toHaveCount(0);
});
test("verified owner dashboard requires server authorization and hides records on rejection", async ({
  page,
}) => {
  const state = await setup(page, {
    owner: true,
    aal: "aal2",
    verifiedFactor: true,
  });
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Manage your academy" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Manage courses" }).click();
  await page.getByRole("button", { name: "New course" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Test course");
  await page.getByRole("button", { name: "Save course" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Change saved and recorded",
  );
  expect(state.writes[0]?.action).toBe("save_course");
  state.denyOwner();
  await page.getByRole("button", { name: "Refresh records" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Owner access could not be verified",
  );
  await expect(page.getByRole("button", { name: "New course" })).toHaveCount(0);
});
test("invitation session consumes password setup only once", async ({
  page,
}) => {
  const state = await setup(page, { active: false });
  const s = state.account();
  const fragment = new URLSearchParams({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    token_type: "bearer",
    expires_in: "3600",
    type: "invite",
  });
  await page.goto("/#" + fragment.toString());
  await expect(
    page.getByRole("heading", { name: "Accept your invitation" }),
  ).toBeVisible();
  await page
    .getByLabel("New password", { exact: true })
    .fill("Synthetic!Password123");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("Synthetic!Password123");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(
    page.getByRole("heading", { name: "Awaiting course access" }),
  ).toBeVisible();
  expect(state.passwordSaves()).toBe(1);
  await expect(page).not.toHaveURL(/access_token/);
  await page.getByRole("button", { name: "Check approval" }).click();
  await expect(
    page.getByRole("heading", { name: "Awaiting course access" }),
  ).toBeVisible();
});
test("invalid invitation does not grant access to another session", async ({
  page,
}) => {
  await setup(page);
  await page.goto("/#error=access_denied&error_code=otp_expired");
  await expect(page.getByRole("alert")).toContainText("invalid or expired");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
});
test("recovery request uses the configured redirect and never reveals account existence", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email address").fill("anyone@example.invalid");
  await page.getByRole("button", { name: "Send recovery link" }).click();
  await expect(page.getByRole("status")).toContainText(
    "If this address has an eligible account",
  );
  expect(state.calls).toContain("POST /auth/v1/recover");
  expect(state.recoveryRedirects).toEqual([
    "https://marc-learning-portal.marcwriting26.workers.dev",
  ]);
});
test("mobile login stays within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await setup(page);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("invitation password setup survives a page reload", async ({ page }) => {
  const state = await setup(page, { active: false });
  const s = state.account();
  const fragment = new URLSearchParams({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    token_type: "bearer",
    expires_in: "3600",
    type: "invite",
  });
  await page.goto("/#" + fragment.toString());
  await expect(
    page.getByRole("heading", { name: "Accept your invitation" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Accept your invitation" }),
  ).toBeVisible();
  expect(state.passwordSaves()).toBe(0);
});
test("owner challenge succeeds and only then requests admin data", async ({
  page,
}) => {
  const state = await setup(page, { owner: true, verifiedFactor: true });
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Secure owner access" }),
  ).toBeVisible();
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Manage your academy" }),
  ).toBeVisible();
  expect(state.calls.some((p) => p.endsWith("/verify"))).toBe(true);
});
test("invalid action link cannot use an existing session to change a password", async ({
  page,
}) => {
  const state = await setup(page);
  await page.goto("/");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
  await page.goto("/#error=access_denied&error_code=otp_expired");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Invalid action link" }),
  ).toBeVisible();
  expect(state.passwordSaves()).toBe(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Your next chapter awaits." }),
  ).toBeVisible();
});

for (const width of [320, 390, 768]) {
  test(`student learning and account screens fit ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await setup(page);
    await page.goto("/");
    await login(page);
    await expect(
      page.getByRole("heading", { name: "Mock writing course" }),
    ).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Student navigation" });
    await expect(
      nav.getByRole("button", { name: "My courses" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: test.info().outputPath("student-mobile.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Open course" }).click();
    await expect(
      page.getByRole("heading", { name: "Mock lesson" }),
    ).toBeVisible();
    await expect(page.getByText("Recording not yet available")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await nav.getByRole("button", { name: "Account", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Your learning account" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Contact support" }).last(),
    ).toHaveAttribute("href", "mailto:marcwriting26@gmail.com");
  });
  test(`owner navigation and forms fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await setup(page, { owner: true, aal: "aal2", verifiedFactor: true });
    await page.goto("/");
    await login(page);
    await expect(
      page.getByRole("heading", { name: "A clear view of your academy." }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath("owner-mobile.png"),
      fullPage: true,
    });
    for (const tab of ["Students", "Courses", "Access", "Audit"]) {
      await page
        .getByRole("navigation", { name: "Owner navigation" })
        .getByRole("button", { name: tab, exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: tab, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
  });
}
test("owner student search returns an honest empty state and keeps approval actions", async ({
  page,
}) => {
  const state = await setup(page, {
    owner: true,
    aal: "aal2",
    verifiedFactor: true,
  });
  await page.goto("/");
  await login(page);
  await page.getByRole("button", { name: "Review student" }).click();
  await expect(page.getByLabel("Search students")).toHaveValue(
    "student@example.invalid",
  );
  await page.getByLabel("Search students").fill("no matching student");
  await expect(page.getByRole("status")).toHaveText(
    "No students match your search.",
  );
  await page.getByLabel("Search students").fill("");
  await page.getByLabel("Approved for learning").check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Save student" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Change saved and recorded",
  );
  expect(state.writes[0]).toMatchObject({
    action: "set_student",
    input: { user_id: studentId, active: true },
  });
});
test("desktop screens load local typography and decorative icons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await setup(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your next chapter awaits." }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () =>
        document.fonts.check('16px "DM Sans Variable"') &&
        document.fonts.check('38px "Lora Variable"'),
    ),
  ).toBe(true);
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }).locator("svg"),
  ).toHaveAttribute("aria-hidden", "true");
  await page.screenshot({
    path: test.info().outputPath("login-desktop.png"),
    fullPage: true,
  });
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("student-desktop.png"),
    fullPage: true,
  });
});

test("strict production CSP allows local fonts, icons and authenticated navigation", async ({
  page,
}) => {
  const { readFileSync } = await import("node:fs");
  const policy = readFileSync("public/_headers", "utf8")
    .split("\n")
    .find((line) => line.trim().startsWith("Content-Security-Policy:"))!
    .trim()
    .slice("Content-Security-Policy:".length)
    .trim();
  await setup(page);
  await page.addInitScript(() => {
    (window as Window & { marcCspViolations: string[] }).marcCspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (
        window as Window & { marcCspViolations: string[] }
      ).marcCspViolations.push(event.violatedDirective);
    });
  });
  await page.route("http://127.0.0.1:4173/", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), "content-security-policy": policy },
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your next chapter awaits." }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Email address")).toBeFocused();
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Mock writing course" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        (window as Window & { marcCspViolations: string[] }).marcCspViolations,
    ),
  ).toEqual([]);
});
