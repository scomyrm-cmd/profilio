import type {Metadata} from 'next';
import {auth, githubLoginConfigured, signIn, signOut} from '@/auth';
import {isOwnerId, OWNER_GITHUB_LOGIN, OWNER_STUDIO_PATH} from '@/lib/owner';
import {OwnerStudio} from '@/components/owner-studio';
import {getPublicProfile} from '@/lib/profile-store';
import './admin.css';
import {Arrow} from '@/components/icons';

export const metadata: Metadata = {title: 'Owner studio — Bouya', robots: {index: false, follow: false}, alternates: {canonical: OWNER_STUDIO_PATH}};
export const dynamic = 'force-dynamic';

export default async function AdminPage({searchParams}: {searchParams: Promise<{error?: string; view?: string}>}) {
  const configured = githubLoginConfigured();
  const session = configured ? await auth() : null;
  const owner = isOwnerId(session?.user?.id);
  const {error, view} = await searchParams;
  const profile = await getPublicProfile();
  return <main className="admin-page section-shell" id="main">
    <header className="admin-header"><a className="admin-wordmark" href="/" aria-label="Back to portfolio">b.</a><span className="mono">BOUYA / OWNER STUDIO</span><a className="text-link" href="/">View portfolio <Arrow diagonal/></a></header>
    {owner ? <>
      <div className="admin-heading"><div><span className="mono eyebrow">YOUR WORK. YOUR WORDS.</span><h1>The learning<br/><em>side of things.</em></h1><p>Keep your skills and certificates here. Publish the ones you want to share.</p></div><form action={async () => {'use server'; await signOut({redirectTo: OWNER_STUDIO_PATH});}}><span className="mono">SIGNED IN / {OWNER_GITHUB_LOGIN}</span><button className="text-link" type="submit">Sign out <Arrow diagonal/></button></form></div>
      <OwnerStudio initialView={view === 'profile' ? 'profile' : 'credentials'}/>
    </> : <div className="admin-login"><span className="admin-key" aria-hidden="true"><Arrow diagonal/></span><span className="mono eyebrow">A LITTLE SPACE, JUST FOR YOU</span><h1>Behind<br/><em>the scenes.</em></h1><p>Manage your skills and certificates with your GitHub account.</p>
      {error && <p className="admin-error" role="alert">{error === 'AccessDenied' ? 'This studio is reserved for the portfolio owner. Use your scomyrm-cmd account.' : 'Sign-in could not finish. Please try again.'}</p>}
      {configured ? <form action={async () => {'use server'; await signIn('github', {redirectTo: OWNER_STUDIO_PATH});}}><button className="button button-blue" type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.86c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.64-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.6 9.6 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.33 4.69-4.56 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>Continue with GitHub <Arrow diagonal/></button></form> : <div className="admin-setup"><strong>GitHub connection is being set up.</strong><p>Owner sign-in will appear here as soon as the GitHub app is connected.</p></div>}
      <p className="admin-login-note mono">OWNER ACCESS / @{OWNER_GITHUB_LOGIN}</p>
    </div>}
    <footer className="admin-footer mono">{profile.name.toUpperCase()} / BUILT WITH CURIOSITY.</footer>
  </main>;
}
