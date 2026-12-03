import dns from 'node:dns';
import { NextRequest, NextResponse } from 'next/server';

dns.setDefaultResultOrder('ipv4first');

const normalizeBackendApiTarget = (raw?: string): string => {
  const cleaned = (raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);

async function proxyHandler(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetBase = normalizeBackendApiTarget(
    process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL
  );
  const targetUrl = `${targetBase}/${path.join('/')}${req.nextUrl.search}`;

  const forwardHeaders = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  if (!forwardHeaders.has('origin')) {
    forwardHeaders.set('origin', req.nextUrl.origin);
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
  const requestBody = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: requestBody && requestBody.byteLength > 0 ? requestBody : undefined,
      redirect: 'manual',
    });

    const responseHeaders = new Headers();
    const contentType = upstreamRes.headers.get('content-type');
    if (contentType) responseHeaders.set('content-type', contentType);

    const contentDisposition = upstreamRes.headers.get('content-disposition');
    if (contentDisposition) responseHeaders.set('content-disposition', contentDisposition);

    const cacheControl = upstreamRes.headers.get('cache-control');
    if (cacheControl) responseHeaders.set('cache-control', cacheControl);

    const isHttpLocal = req.nextUrl.protocol === 'http:';
    const setCookies = upstreamRes.headers.getSetCookie
      ? upstreamRes.headers.getSetCookie()
      : [];

    for (const rawCookie of setCookies) {
      let adjusted = rawCookie.replace(/;\s*Domain=[^;]+/gi, '');
      if (isHttpLocal) {
        adjusted = adjusted
          .replace(/;\s*Secure/gi, '')
          .replace(/;\s*SameSite=None/gi, '; SameSite=Lax');
      }
      responseHeaders.append('set-cookie', adjusted);
    }

    const resBuffer = await upstreamRes.arrayBuffer();
    return new NextResponse(resBuffer, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('[Frontend API Proxy] Upstream request failed:', targetUrl, error);
    return NextResponse.json(
      {
        success: false,
        code: 'PROXY_UPSTREAM_ERROR',
        message: 'Unable to reach backend API server.',
      },
      { status: 502 }
    );
  }
}

export const dynamic = 'force-dynamic';

export {
  proxyHandler as GET,
  proxyHandler as POST,
  proxyHandler as PUT,
  proxyHandler as PATCH,
  proxyHandler as DELETE,
  proxyHandler as HEAD,
  proxyHandler as OPTIONS,
};
