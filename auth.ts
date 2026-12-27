import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import {isOwnerId, maySignIn, OWNER_STUDIO_PATH} from '@/lib/owner';
import {githubOAuthConfig} from '@/lib/github-auth-config';

const github = githubOAuthConfig(process.env);

export function githubLoginConfigured() {
  return Boolean(process.env.AUTH_SECRET && github.clientId && github.clientSecret);
}

export const {handlers, auth, signIn, signOut} = NextAuth({
  providers: [GitHub({
    clientId: github.clientId,
    clientSecret: github.clientSecret,
    // Identity only: no repository, write, or private-email permissions.
    authorization: {params: {scope: 'read:user'}},
    checks: ['pkce', 'state'],
  })],
  session: {strategy: 'jwt', maxAge: 8 * 60 * 60},
  pages: {signIn: OWNER_STUDIO_PATH, error: OWNER_STUDIO_PATH},
  callbacks: {
    signIn({account, profile}) {return maySignIn(account?.provider, profile);},
    jwt({token, account, profile}) {
      if (account) {
        if (!maySignIn(account.provider, profile)) return null;
        token.ownerId = String(profile!.id);
      }
      // Session updates from the browser cannot change the owner ID.
      if (!isOwnerId(token.ownerId)) return null;
      return token;
    },
    session({session, token}) {
      session.user.id = isOwnerId(token.ownerId) ? String(token.ownerId) : '';
      return session;
    },
  },
});
