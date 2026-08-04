/**
 * Which build is actually running.
 *
 * Worth having because "is my fix live yet?" is otherwise unanswerable
 * without opening the Vercel dashboard — and it's the question you ask
 * precisely when something looks wrong.
 */

const sha = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA;

/** Short commit hash, or "dev" when running locally. */
export const COMMIT = sha ? sha.slice(0, 7) : "dev";

export const IS_DEPLOYED = Boolean(sha);

/** When this build was compiled. */
export const BUILT_AT = process.env.NEXT_PUBLIC_BUILD_TIME ?? null;

export const COMMIT_URL = sha
  ? `https://github.com/desertmango5/sproutlab/commit/${sha}`
  : null;
