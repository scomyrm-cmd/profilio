import {auth} from '@/auth';
import {isOwnerId} from '@/lib/owner';
import {listCredentials, readCredentialFile} from '@/lib/credentials-store';
import {validId} from '@/lib/credentials-core';
import {privateHeaders} from '@/lib/admin-request';
export const runtime = 'nodejs';
export async function GET(_request: Request, {params}: {params: Promise<{id: string}>}) {
  try {
    const {id} = await params;
    if (!validId(id)) return new Response(null, {status: 404, headers: privateHeaders});
    const entry = (await listCredentials()).find(item => item.id === id);
    if (!entry?.file) return new Response(null, {status: 404, headers: privateHeaders});
    if (!entry.published && !isOwnerId((await auth())?.user?.id)) return new Response(null, {status: 404, headers: privateHeaders});
    const file = await readCredentialFile(entry.file);
    if (!file || file.statusCode !== 200) return new Response(null, {status: 404, headers: privateHeaders});
    return new Response(file.stream, {headers: {...privateHeaders,
      'Content-Type': entry.file.type, 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'",
      'Content-Disposition': `${entry.file.type === 'application/pdf' ? 'attachment' : 'inline'}; filename="certificate-${id}.${entry.file.type === 'application/pdf' ? 'pdf' : 'webp'}"`,
    }});
  } catch {return Response.json({error: 'The file is temporarily unavailable.'}, {status: 503, headers: privateHeaders});}
}
