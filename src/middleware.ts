import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "poll-app-secret-key-change-in-production-2026"
);

// Exact public paths (no auth needed)
const PUBLIC_PATHS = ["/login", "/register"];
const PUBLIC_API_PREFIXES = ["/api/auth"];

// Regex patterns for public poll access (voting without login)
const PUBLIC_POLL_PATTERNS = [
  /^\/poll\/\d+$/,              // /poll/[id] - voting page
  /^\/poll\/\d+\/results$/,     // /poll/[id]/results - results page
  /^\/api\/polls\/\d+$/,        // GET /api/polls/[id] - poll detail
  /^\/api\/polls\/\d+\/vote$/,  // POST /api/polls/[id]/vote - submit vote
  /^\/api\/polls\/\d+\/results$/, // GET /api/polls/[id]/results - results data
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return true;
  if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) return true;
  if (PUBLIC_POLL_PATTERNS.some((r) => r.test(pathname))) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const publicPath = isPublicPath(pathname);

  // For non-public paths, require valid auth token
  if (!publicPath) {
    const token = request.cookies.get("auth_token")?.value;
    if (!token) {
      if (!pathname.startsWith("/api")) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }
    try {
      await jwtVerify(token, SECRET);
    } catch {
      if (!pathname.startsWith("/api")) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.json({ error: "登录已过期，请重新登录" }, { status: 401 });
    }
  }

  // Public paths pass through (auth is optional, handled in route handlers)
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
