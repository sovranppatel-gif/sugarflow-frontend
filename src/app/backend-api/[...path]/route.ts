import dns from 'node:dns';
import { NextRequest, NextResponse } from 'next/server';

dns.setDefaultResultOrder('ipv4first');

const normalizeBackendApiTarget = (raw?: string): string => {
  const cleaned = (raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};

const ALLOWED_FORWARD_HEADERS = [
  'accept',
  'accept-language',
  'authorization',
  'content-type',
  'cookie',
  'x-csrf-token',
  'user-agent',
];

async function proxyHandler(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetBase = normalizeBackendApiTarget(
    process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL
  );
  const targetUrl = `${targetBase}/${path.join('/')}${req.nextUrl.search}`;

  // Allowlist safe client headers only — never forward x-vercel-* or x-forwarded-* headers between Vercel deployments
  const forwardHeaders = new Headers();
  for (const headerName of ALLOWED_FORWARD_HEADERS) {
    const val = req.headers.get(headerName);
    if (val) {
      forwardHeaders.set(headerName, val);
    }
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

    const contentType = upstreamRes.headers.get('content-type') || '';
    const resBuffer = await upstreamRes.arrayBuffer();

    if (upstreamRes.status === 404 && !contentType.includes('application/json')) {
      const textPreview = Buffer.from(resBuffer).toString('utf8').slice(0, 300);
      if (textPreview.includes('DEPLOYMENT_NOT_FOUND')) {
        let targetHost = 'unknown';
        try {
          targetHost = new URL(targetUrl).host;
        } catch {
          // ignore parse error
        }
        return NextResponse.json(
          {
            success: false,
            code: 'UPSTREAM_DEPLOYMENT_NOT_FOUND',
            message: `Backend host (${targetHost}) returned Vercel DEPLOYMENT_NOT_FOUND. Check NEXT_PUBLIC_API_URL in Frontend Vercel Environment Variables.`,
          },
          { status: 502 }
        );
      }
    }

    const responseHeaders = new Headers();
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
