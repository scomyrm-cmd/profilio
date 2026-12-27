import {listCredentials, saveCredential} from '@/lib/credentials-store';
import {parseCredential} from '@/lib/credentials-core';
import {requireOwner, readUploadForm, uploadedFile, refreshCredentials, privateHeaders, requestError} from '@/lib/admin-request';
export const runtime = 'nodejs';
export async function GET() {
  try {await requireOwner(); return Response.json({items: await listCredentials()}, {headers: privateHeaders});}
  catch (error) {return requestError(error);}
}
export async function POST(request: Request) {
  try {
    await requireOwner(request);
    const data = await readUploadForm(request);
    const item = await saveCredential(parseCredential(data), uploadedFile(data));
    refreshCredentials();
    return Response.json({item}, {status: 201, headers: privateHeaders});
  } catch (error) {return requestError(error);}
}
