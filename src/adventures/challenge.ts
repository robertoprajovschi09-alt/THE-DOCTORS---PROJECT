import type { Station } from './quests.ts'

export type Task = { kind:'answer'|'photo'; prompt:string; hint?:string }

const tasks:Record<string,Task[]> = {
  museum:[
    {kind:'answer',prompt:'Sunt a patra planetă de la Soare. Mi se spune și Planeta Roșie. Cine sunt?',hint:'Numele meu începe cu M și are cinci litere.'},
    {kind:'photo',prompt:'Fotografiază o planetă din decor sau firma „Muzeul Planetelor”.',hint:'Poți rămâne afară. În demo poți fotografia și un desen al unei planete.'},
  ],
  wheel:[{kind:'answer',prompt:'Am cabine, dar nu sunt tren. Mă învârt și îți arăt NIBIRU de sus. Ce sunt?',hint:'Sunt cea mai mare roată din parc.'}],
  brand:[{kind:'answer',prompt:'Ce cuvânt de trei litere înseamnă „soare” în spaniolă și se ascunde în SOLIA?',hint:'Citește primele trei litere de pe stand.'}],
  sunset:[{kind:'photo',prompt:'Surprinde apusul deasupra mării sau rama foto de la mal.'}],
  neon:[{kind:'photo',prompt:'Fotografiază tunelul cu arcuri de neon.'}],
  planet:[{kind:'photo',prompt:'Fotografiază globul din decorul de pe Promenada Sud.'}],
}
export function tasksFor(point:Station):Task[] {
  if(point.quest==='taste')return [{kind:'photo',prompt:'Fotografiază produsul cumpărat la '+point.zone.toUpperCase()+' ('+point.name.split(' · ')[1]+').',hint:'Păstrează codul primit la casă pentru pasul următor.'}]
  return tasks[point.id]??[]
}
