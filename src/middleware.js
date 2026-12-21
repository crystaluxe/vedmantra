import { NextResponse } from "next/server";

export function middleware(request) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const auth = request.headers.get("authorization");

    const username = "admin";
    const password = process.env.ADMIN_PASSWORD;

    if (password && auth?.startsWith("Basic ")) {
      const token = auth.split(" ")[1];
      const [user, ...pieces] = atob(token).split(":");
      const pass = pieces.join(":");

      if (user === username && pass === password) {
        if (pathname.startsWith("/admin/api/")) {
          const url=request.nextUrl.clone();
          url.pathname=pathname.replace("/admin/api/", "/api/admin/");
          return NextResponse.rewrite(url);
        }
        return NextResponse.next();
      }
    }

    return new NextResponse("Authentication required", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Vedmantra Admin"',
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};