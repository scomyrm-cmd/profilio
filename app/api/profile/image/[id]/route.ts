import {readProfilePicture} from '@/lib/profile-store';
import {validId} from '@/lib/credentials-core';
export const runtime = 'nodejs';
export async function GET(_request: Request, {params}: {params: Promise<{id: string}>}) {
  try {
    const {id} = await params;
    if (!validId(id)) return new Response(null, {status: 404});
    const image = await readProfilePicture(id);
    if (!image || image.statusCode !== 200) return new Response(null, {status: 404});
    return new Response(image.stream, {headers: {'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400, immutable'}});
  } catch {return new Response(null, {status: 503, headers: {'Cache-Control': 'no-store'}});}
}
