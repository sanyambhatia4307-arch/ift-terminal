export const dynamic = "force-dynamic";

/** Says that the app is up, and which commit is live. */
export function GET() {
  return Response.json({
    ok: true,
    service: "ift-terminal",
    commit: process.env.RENDER_GIT_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    deployedAt: new Date().toISOString(),
    node: process.version,
  });
}
