import {listCredentials, storageConfigured} from '@/lib/credentials-store';
import {toPublicCredential} from '@/lib/credentials-core';
export const runtime = 'nodejs';
export async function GET() {
  try {
    const items = storageConfigured() ? (await listCredentials()).filter(item => item.published).map(toPublicCredential) : [];
    return Response.json({items}, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return Response.json({error: 'The learning shelf is unavailable. Try again shortly.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
