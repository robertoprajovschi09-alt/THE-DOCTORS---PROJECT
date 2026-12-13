import { demoDispatch, type DispatchEnv } from './dispatch.ts'
import { demoHeat, receiveHeat } from './heat.ts'
import { ensureTables } from './db.ts'
import { screenCodes } from './questGate.ts'
import { passportApi } from './passport.ts'
import { plannerApi } from './planner.ts'
import { actions, beerEvents, faqs, festivals, locations } from '../src/home/homeData.ts'

const catalog = { actions, beerEvents, faqs, festivals, locations }

export default {
  async fetch(request: Request, env: Env) {
    const { pathname } = new URL(request.url)
    const heatToken=(env as Env & {QUEST_HEAT_TOKEN?:string})?.QUEST_HEAT_TOKEN
    const dispatch=env as Env & DispatchEnv & {QUEST_DEMO_HEAT_TOKEN?:string}
    if(pathname==='/api/quests/dispatch/demo')return demoDispatch(request,dispatch)
    if(pathname==='/api/quests/heat/demo'){
      const token=dispatch.QUEST_DEMO_HEAT_TOKEN
      if(request.method==='GET')return demoHeat(env.PASAPORT_DB,!!token)
      return receiveHeat(request,env.PASAPORT_DB,token,true)
    }
    if(pathname==='/api/quests/heat')return receiveHeat(request,env.PASAPORT_DB,heatToken)
    if (pathname==='/api/quests/screens' && request.method==='GET') {
      await ensureTables(env.PASAPORT_DB)
      return Response.json(await screenCodes(env.PASAPORT_DB,Date.now()),{headers:{'Cache-Control':'no-store'}})
    }
    if (pathname === '/api/plan') return plannerApi(request, env)
    if (['/api/passport','/api/operator','/api/action','/api/quests/promenada/claim'].includes(pathname)) {
      return passportApi(request, env.PASAPORT_DB, pathname,!!heatToken,dispatch)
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
