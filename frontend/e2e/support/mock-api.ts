import type { BrowserContext, Page, Route } from "@playwright/test";

type MockUser = {
  id: string;
  email: string;
  onboardingCompleted: boolean;
};

type MockMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type MockSession = {
  id: string;
  title: string;
  updatedAt: string;
  messages: MockMessage[];
};

type MockProfile = Record<string, unknown> & { resumeFileName: string | null };

export type MockState = {
  signedIn: boolean;
  onboardingCompleted: boolean;
  email: string;
  profile: MockProfile | null;
  sessions: MockSession[];
  resumeAnalysisFails: boolean;
};

export const validPassword = "correct-password1";
export const takenEmail = "taken@example.com";
export const assistantReply =
  "Start with the roles that match your strongest skills.";
export const markdownUserMessage = "Keep **my notes** literal.";
export const markdownAssistantReply = `# Application plan

Start with **two priorities** and keep *each answer* concise.

1. Tailor your resume
2. Practice one story

- Use \`STAR\` structure
- Quantify the result

> Keep every claim honest.

| Step | Goal |
| --- | --- |
| Resume | Match the role |
| Interview | Show evidence |

~~~text
A very long example line that should stay inside its own horizontally scrollable code block instead of widening the conversation page beyond the viewport.
~~~

Read [the interview guide](https://example.com/guide) and email [support](mailto:help@example.com).

[Unsafe link](javascript:alert(1))

![Tracking image](https://example.com/tracker.png)

<script>window.markdownExecuted = true</script>`;

const timestamp = "2026-11-20T10:00:00.000Z";
let counter = 0;

function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

function json(route: Route, status: number, body: unknown, headers = {}) {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  });
}

function toSummary({ id, title, updatedAt }: MockSession) {
  return { id, title, updatedAt };
}

function buildExchange(content: string) {
  return {
    userMessage: {
      id: nextId("message"),
      role: "user" as const,
      content,
      createdAt: timestamp,
    },
    assistantMessage: {
      id: nextId("message"),
      role: "assistant" as const,
      content: assistantReply,
      createdAt: timestamp,
    },
  };
}

export function seedSession(): MockSession {
  return {
    id: "session-seed",
    title: "Resume review for backend roles",
    updatedAt: timestamp,
    messages: [
      {
        id: "message-seed-1",
        role: "user",
        content: "Can you review my resume for backend roles?",
        createdAt: timestamp,
      },
      {
        id: "message-seed-2",
        role: "assistant",
        content: "Yes. Share the roles you are targeting first.",
        createdAt: timestamp,
      },
    ],
  };
}

export function seedMarkdownSession(): MockSession {
  return {
    id: "session-markdown",
    title: "Markdown response review",
    updatedAt: timestamp,
    messages: [
      {
        id: "message-markdown-user",
        role: "user",
        content: markdownUserMessage,
        createdAt: timestamp,
      },
      {
        id: "message-markdown-assistant",
        role: "assistant",
        content: markdownAssistantReply,
        createdAt: timestamp,
      },
    ],
  };
}

export const seededProfile: MockProfile = {
  fullName: "Ada Obi",
  phone: "+2348012345678",
  location: "Abuja, Nigeria",
  headline: "Backend engineer",
  linkedinUrl: null,
  portfolioUrl: null,
  experiences: [],
  education: [],
  skills: ["Python"],
  desiredRoles: ["Backend engineer"],
  preferredLocations: ["Abuja"],
  workModes: ["remote"],
  resumeFileName: null,
};

export async function addSessionCookie(
  context: BrowserContext,
  baseURL: string,
) {
  await context.addCookies([
    { name: "access_token", value: "test", url: baseURL },
  ]);
}

export async function mockApi(
  page: Page,
  overrides: Partial<MockState> = {},
): Promise<MockState> {
  const state: MockState = {
    signedIn: false,
    onboardingCompleted: false,
    email: "ada@example.com",
    profile: null,
    sessions: [],
    resumeAnalysisFails: false,
    ...overrides,
  };

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/api/v1", "");
    const method = request.method();
    const body = request.headers()["content-type"]?.includes("application/json")
      ? (request.postDataJSON?.() ?? null)
      : null;
    const cookieHeaders = {
      "set-cookie": "access_token=test; Path=/; HttpOnly; SameSite=Lax",
    };
    const user: MockUser = {
      id: "user-1",
      email: state.email,
      onboardingCompleted: state.onboardingCompleted,
    };

    if (path === "/auth/sign-up" && method === "POST") {
      if (body.email === takenEmail) {
        return json(route, 409, {
          detail: "An account with this email already exists",
        });
      }
      state.signedIn = true;
      state.email = body.email;
      return json(route, 201, { ...user, email: body.email }, cookieHeaders);
    }

    if (path === "/auth/sign-in" && method === "POST") {
      if (body.password !== validPassword) {
        return json(route, 401, { detail: "Email or password is incorrect" });
      }
      state.signedIn = true;
      state.email = body.email;
      return json(route, 200, { ...user, email: body.email }, cookieHeaders);
    }

    if (path === "/auth/sign-out") {
      state.signedIn = false;
      return route.fulfill({
        status: 204,
        headers: { "set-cookie": "access_token=; Path=/; Max-Age=0" },
      });
    }

    if (path === "/auth/refresh") {
      return json(route, 401, { detail: "Not authenticated" });
    }

    if (!state.signedIn) {
      return json(route, 401, { detail: "Not authenticated" });
    }

    if (path === "/users/me") {
      return json(route, 200, user);
    }

    if (path === "/profile/resume/analyze" && method === "POST") {
      if (state.resumeAnalysisFails) {
        return json(route, 422, {
          detail:
            "We could not read enough text from that CV. Try another file or enter your details manually.",
        });
      }
      return json(route, 200, {
        fullName: "Ada Obi",
        phone: "+2348012345678",
        location: "Abuja, Nigeria",
        headline: "Backend engineer",
        linkedinUrl: "",
        portfolioUrl: "https://ada.dev",
        experiences: [
          {
            company: "Acme Labs",
            title: "Software engineer",
            startDate: "2023-01",
            endDate: "",
            isCurrent: true,
            description: "Built APIs",
          },
        ],
        education: [
          {
            institution: "Ahmadu Bello University",
            degree: "B.Eng.",
            fieldOfStudy: "Computer engineering",
            startYear: "2021",
            endYear: "2026",
          },
        ],
        skills: ["Python", "FastAPI"],
      });
    }

    if (path === "/profile/onboarding" && method === "POST") {
      const multipart = request.postData() ?? "";
      state.profile = {
        ...seededProfile,
        fullName: "Ada Obi",
        resumeFileName: multipart.includes('filename="') ? "resume.pdf" : null,
      };
      state.onboardingCompleted = true;
      return json(route, 200, state.profile);
    }

    if (path === "/profile" && method === "GET") {
      return state.profile
        ? json(route, 200, state.profile)
        : json(route, 404, { detail: "Profile not found" });
    }

    if (path === "/profile" && method === "PUT") {
      state.profile = {
        ...body,
        resumeFileName: state.profile?.resumeFileName ?? null,
      };
      state.onboardingCompleted = true;
      return json(route, 200, state.profile);
    }

    if (path === "/profile/resume" && method === "POST") {
      state.profile = {
        ...(state.profile ?? seededProfile),
        resumeFileName: "resume.pdf",
      };
      return json(route, 200, state.profile);
    }

    if (path === "/chat/sessions" && method === "GET") {
      return json(route, 200, state.sessions.map(toSummary));
    }

    if (path === "/chat/sessions" && method === "POST") {
      const exchange = buildExchange(body.content);
      const session: MockSession = {
        id: nextId("session"),
        title: body.content.slice(0, 60),
        updatedAt: timestamp,
        messages: [exchange.userMessage, exchange.assistantMessage],
      };
      state.sessions.unshift(session);
      return json(route, 201, session);
    }

    const sessionMatch = path.match(/^\/chat\/sessions\/([^/]+)(\/messages)?$/);
    if (sessionMatch) {
      const session = state.sessions.find(
        (item) => item.id === sessionMatch[1],
      );
      if (!session) {
        return json(route, 404, { detail: "Conversation not found" });
      }
      if (sessionMatch[2] && method === "POST") {
        const exchange = buildExchange(body.content);
        session.messages.push(exchange.userMessage, exchange.assistantMessage);
        return json(route, 201, exchange);
      }
      return json(route, 200, session);
    }

    return json(route, 404, { detail: "Not found" });
  });

  return state;
}
