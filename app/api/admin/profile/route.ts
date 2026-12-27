import {getProfileEditor, saveProfile} from '@/lib/profile-store';
import {parseProfile} from '@/lib/profile-core';
import {requireOwner, readUploadForm, uploadedFile, privateHeaders, requestError} from '@/lib/admin-request';
export const runtime = 'nodejs';
export async function GET() {
  try {await requireOwner(); return Response.json(await getProfileEditor(), {headers: privateHeaders});}
  catch (error) {return requestError(error);}
}
export async function PUT(request: Request) {
  try {
    await requireOwner(request);
    const data = await readUploadForm(request);
    const result = await saveProfile(parseProfile(data), String(data.get('revision') ?? ''), uploadedFile(data), data.get('resetPicture') === 'true');
    return Response.json(result, {headers: privateHeaders});
  } catch (error) {return requestError(error);}
}
