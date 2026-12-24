import {getProjects} from '@/lib/github';
export const revalidate = 3600;
export async function GET() {
  const data = await getProjects();
  return Response.json(data, {status: data.status === 'unavailable' ? 503 : 200,
    headers: {'Cache-Control': data.status === 'live' ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'public, s-maxage=60, stale-while-revalidate=300'}});
}
