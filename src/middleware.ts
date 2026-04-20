import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

/**
 * MIDDLEWARE — runs before every request
 *
 * HOW IT WORKS:
 *   1. Next.js intercepts the request before it hits any page/API
 *   2. clerkMiddleware reads the session cookie / Bearer token
 *   3. If the route is protected AND the user isn't signed in → redirect to /sign-in
 *   4. Otherwise → let the request through
 *
 * PUBLIC ROUTES = pages anyone can visit (no login needed)
 * Everything else is automatically protected.
 */
const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)", // Clerk handles sub-paths like /sign-in/sso-callback
  "/sign-up(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    // protect() redirects unauthenticated users to /sign-in
    await auth.protect();
  }
});

export const config = {
  // Which paths the middleware runs on.
  // This matcher skips Next.js internals (_next) and static files.
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
