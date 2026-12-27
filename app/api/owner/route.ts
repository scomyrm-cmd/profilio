import {auth} from '@/auth';
import {isOwnerId} from '@/lib/owner';
import {privateHeaders} from '@/lib/admin-request';
export async function GET() {
  const session = process.env.AUTH_SECRET ? await auth() : null;
  return Response.json({owner: isOwnerId(session?.user?.id)}, {headers: privateHeaders});
}
