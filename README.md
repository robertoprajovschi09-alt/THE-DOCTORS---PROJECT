# The Doctors · Pașaport

Prototip pentru Hackstage 2026. Prima versiune afișează un bilet de test pe mobil. Mesajul „Conexiune activă” apare doar după ce aplicația primește un răspuns valid de la Worker. Butonul repetă cererea. Nu există încă date persistente, conturi sau plăți.

## Pornire pe fiecare laptop

Instalați [Node.js 24 LTS](https://nodejs.org/) și [Git](https://git-scm.com/downloads). Folosiți contul GitHub care are acces la proiect.

```sh
git clone https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT.git
cd THE-DOCTORS---PROJECT
```

Alegeți **o singură ramură** din tabel. Comanda se rulează în folderul proiectului.

| Cine | Comandă | Prima sarcină |
| --- | --- | --- |
| Andrei | `git switch ui/home` | Reconstruiește Home din capturile aplicației în `src/home/Home.tsx` și `src/home/Home.module.css`. Definește culorile și fonturile în `src/ui/tokens.css`. |
| Roberto | `git switch ui/navigation` | Adaugă bara de jos și rutele în `src/App.tsx`. Gestionează stilurile comune, API-ul în `worker/index.ts` și configurarea Cloudflare. |

```sh
npm ci
npm run dev
```

Deschideți linkul local afișat în terminal. Verificați ecranul în modul pentru telefon. Pentru a testa pe două telefoane folosiți adresa publicată de Cloudflare după integrarea în `main`.

## Lucru în paralel

1. Păstrați exportul implicit al componentei Home. Roberto o afișează la `#/` prin React Router.
2. Verificați modificările cu `git status`. Adăugați doar fișierele la care ați lucrat.
3. Rulați `npm test`, `npm run lint` și `npm run build` înainte de a trimite codul.
4. Faceți commit și `git push` pe ramura proprie. Deschideți un [pull request](https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/compare) către `main`. Verificați împreună schimbările înainte de integrare.
5. După conectarea cu Workers Builds, fiecare actualizare a ramurii `main` declanșează publicarea pe Cloudflare. Codul din GitHub e privat, dar linkul demonstrației este public. Țineți capturile private, codurile QR reale, cheile și datele personale în afara aplicației și a istoricului Git.

## Verificarea tehnică

- `GET /api/health` returnează `ok`, `service` și ora UTC a Worker-ului. Frontendul și API-ul folosesc aceeași adresă.
- `npm run preview` pornește local versiunea compilată. `npm run cf-typegen` regenerează tipurile după schimbarea configurației Worker-ului.
- În Workers Builds folosiți `npm run build` pentru compilare și `npx wrangler deploy` pentru publicare. Pluginul Cloudflare pentru Vite generează configurația de publicare.
- Etapa următoare folosește date de test. Vom conecta Cloudflare D1 când stabilim structura misiunilor și a recompenselor.

## Contribuții

Echipa The Doctors. Configurarea inițială, ecranul de test și verificările API au fost realizate cu ajutorul OpenAI Codex și al șablonului oficial React pentru Cloudflare Workers. Prototipul este independent de sistemele NIBIRU.
