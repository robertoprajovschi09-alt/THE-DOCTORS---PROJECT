import { passportApi } from './passport.ts'
import { plannerApi } from './planner.ts'
import { actions, beerEvents, faqs, festivals, locations } from '../src/home/homeData.ts'

const catalog = { actions, beerEvents, faqs, festivals, locations }

export default {
  async fetch(request: Request, env: Env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/plan') return plannerApi(request, env)
    if (['/api/passport','/api/operator','/api/action','/api/quests/promenada/claim'].includes(pathname)) {
      return passportApi(request, env.PASAPORT_DB, pathname)
    }
    const headers = new Headers({ 'Cache-Control': 'no-store' })

    if (!['/api', '/api/', '/api/health', '/api/home'].includes(pathname)) {
      return Response.json({ ok: false, error: 'NOT_FOUND' }, { status: 404, headers })
    }
    if (request.method !== 'GET') {
      headers.set('Allow', 'GET')
      return Response.json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, { status: 405, headers })
    }
    if (pathname === '/api/home') {
      return Response.json({ ok: true, data: catalog }, { headers })
    }
    return Response.json({
      ok: true,
      service: 'the-doctors',
      time: new Date().toISOString(),
    }, { headers })
  },
} satisfies ExportedHandler<Env>
