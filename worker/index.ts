export default {
  async fetch(request: Request) {
    const { pathname } = new URL(request.url)
    const headers = new Headers({ 'Cache-Control': 'no-store' })

    if (!['/api', '/api/', '/api/health'].includes(pathname)) {
      return Response.json({ ok: false, error: 'NOT_FOUND' }, { status: 404, headers })
    }

    if (request.method !== 'GET') {
      headers.set('Allow', 'GET')
      return Response.json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, { status: 405, headers })
    }

    return Response.json({
      ok: true,
      service: 'the-doctors',
      time: new Date().toISOString(),
    }, { headers })
  },
} satisfies ExportedHandler<Env>
