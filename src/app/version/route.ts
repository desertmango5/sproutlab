import { BUILT_AT, COMMIT } from "@/lib/version";

/**
 * Public on purpose — it has to be readable without signing in, or it can't
 * answer "which build is live?" from outside.
 *
 * Deliberately minimal: the commit hash and build time, no commit message,
 * no branch, no environment details.
 */
export async function GET() {
  return Response.json(
    { commit: COMMIT, builtAt: BUILT_AT },
    { headers: { "cache-control": "no-store" } },
  );
}
