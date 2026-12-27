// Resolve server-side configuration without copying or exposing protected values.
// An optional alias supports an existing sensitive Vercel variable that cannot
// be renamed. The standard AUTH_GITHUB_SECRET always takes precedence.
export function githubOAuthConfig(env: Record<string, string | undefined>) {
  const alias = env.AUTH_GITHUB_SECRET_ENV?.trim();
  return {
    clientId: env.AUTH_GITHUB_ID?.trim(),
    clientSecret: (env.AUTH_GITHUB_SECRET || (alias ? env[alias] : undefined))?.trim(),
  };
}
