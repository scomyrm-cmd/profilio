import {saveCredential, removeCredential} from '@/lib/credentials-store';
import {CredentialError, parseCredential, validId} from '@/lib/credentials-core';
import {requireOwner, readUploadForm, uploadedFile, refreshCredentials, privateHeaders, requestError} from '@/lib/admin-request';
type Context = {params: Promise<{id: string}>};
export const runtime = 'nodejs';
export async function PUT(request: Request, {params}: Context) {
  try {
    await requireOwner(request);
    const {id} = await params;
    if (!validId(id)) throw new CredentialError('Entry not found.', 404);
    const data = await readUploadForm(request);
    const item = await saveCredential(parseCredential(data), uploadedFile(data), {id, revision: String(data.get('revision') ?? ''), removeFile: data.get('removeFile') === 'true'});
    refreshCredentials();
    return Response.json({item}, {headers: privateHeaders});
  } catch (error) {return requestError(error);}
}
export async function DELETE(request: Request, {params}: Context) {
  try {
    await requireOwner(request);
    const {id} = await params;
    if (!validId(id)) throw new CredentialError('Entry not found.', 404);
    const revision = request.headers.get('if-match') ?? '';
    await removeCredential(id, revision);
    refreshCredentials();
    return new Response(null, {status: 204, headers: privateHeaders});
  } catch (error) {return requestError(error);}
}
