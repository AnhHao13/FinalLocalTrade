import { type NextRequest } from 'next/server';

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const base = (process.env.BACKEND_URL ?? 'http://127.0.0.1:3001').replace(/\/+$/, '');
  const upstream = `${base}/api/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ['authorization', 'content-type', 'accept-language']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // nginx sets X-Real-IP to the visitor's address; pass it on so the API rate-limits per visitor,
  // not per frontend container. A client-sent X-Forwarded-For is ignored.
  const visitor = request.headers.get('x-real-ip');
  if (visitor) {
    headers.set('x-real-ip', visitor);
    headers.set('x-forwarded-for', visitor);
  }
  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
      redirect: 'manual',
      cache: 'no-store',
    });
    // Keep the backend's caching for public files (product photos); everything else is no-store.
    const outgoing = new Headers({ 'Cache-Control': response.headers.get('cache-control')?.startsWith('public') ? response.headers.get('cache-control')! : 'no-store' });
    for (const name of ['content-type', 'content-disposition']) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ message: 'Máy chủ LocalTrade chưa kết nối được.' }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };
