// Test-process-only adapter for the real Blob SDK. No application auth bypass.
// Load with NODE_OPTIONS=--import=... for the local browser-test server only.
if (process.env.CERTIFICATE_E2E === '1' && process.env.BLOB_READ_WRITE_TOKEN === 'vercel_blob_rw_teststore_test') {
  const originalFetch = globalThis.fetch;
  const blobs = new Map();
  let revision = 0;
  globalThis.fetch = async function(input, init) {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input.toString());
    const privateRead = url.hostname === 'teststore.private.blob.vercel-storage.com';
    const api = url.origin === 'https://vercel.com' && url.pathname.startsWith('/api/blob');
    if (!privateRead && !api) return originalFetch(input, init);
    const request = new Request(input, init);
    const fail = code => Response.json({error: {code}}, {status: code === 'precondition_failed' ? 412 : 409});
    if (privateRead) {
      const value = blobs.get(decodeURIComponent(url.pathname.slice(1)));
      return value ? new Response(value.body, {headers: {'Content-Type': value.contentType, ETag: value.etag, 'Content-Length': String(value.body.length)}}) : new Response(null, {status: 404});
    }
    if (request.method === 'PUT') {
      const pathname = url.searchParams.get('pathname');
      const current = blobs.get(pathname);
      if (request.headers.has('x-if-match') && request.headers.get('x-if-match') !== current?.etag) return fail('precondition_failed');
      if (current && request.headers.get('x-allow-overwrite') !== '1') return fail('precondition_failed');
      const contentType = request.headers.get('x-content-type');
      const etag = `"${++revision}"`;
      blobs.set(pathname, {body: Buffer.from(await request.arrayBuffer()), contentType, etag});
      const blobUrl = `https://teststore.private.blob.vercel-storage.com/${pathname}`;
      return Response.json({pathname, url: blobUrl, downloadUrl: blobUrl, contentType, contentDisposition: '', etag});
    }
    if (request.method === 'POST' && url.pathname.endsWith('/delete')) {
      const {urls} = await request.json();
      for (const value of urls) blobs.delete(value.startsWith('https:') ? new URL(value).pathname.slice(1) : value);
      return Response.json({});
    }
    return new Response(null, {status: 400});
  };
}
