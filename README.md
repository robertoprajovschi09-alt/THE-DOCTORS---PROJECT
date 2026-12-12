# The Doctors · Pașaport

Prototip pentru Hackstage 2026. Prima versiune afișează un bilet de test pe mobil. Mesajul „Conexiune activă” apare doar după ce aplicația primește un răspuns valid de la Worker. Butonul repetă cererea. Nu există încă date persistente, conturi sau plăți.

## Lucrăm din browser

Fiecare se conectează la propriul cont GitHub și deschide linkul din dreptul numelui. Verificați numele ramurii în stânga jos înainte să editați.

| Cine | Editor GitHub în browser | Ce editează | Test în browser |
| --- | --- | --- | --- |
| Roberto | [ui/navigation](https://github.dev/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/tree/ui/navigation) | Bara de jos și rutele în [src/App.tsx](src/App.tsx), stilurile comune și API-ul din [worker/index.ts](worker/index.ts) | [Codespaces pentru Roberto](https://codespaces.new/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/tree/ui/navigation) |
| Andrei | [ui/home](https://github.dev/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/tree/ui/home) | [Home.tsx](src/home/Home.tsx), [Home.module.css](src/home/Home.module.css) și culorile și fonturile din [tokens.css](src/ui/tokens.css) | [Codespaces pentru Andrei](https://codespaces.new/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/tree/ui/home) |

### Editare în GitHub

1. În GitHub.com puteți selecta ramura, deschide fișierul și apăsa pe creion. Salvați prin **Commit changes** pe ramura proprie.
2. Pentru mai multe fișiere folosiți editorul din tabel sau apăsați tasta `.` pe pagina ramurii. În **Source Control**, apăsați **+** lângă fișierele dorite, scrieți un mesaj și alegeți **Commit & Push**. Până la commit, modificările din github.dev rămân în browser.
3. Păstrați exportul implicit al componentei Home. Roberto o afișează la `#/` prin React Router.

### Testarea unei ramuri înainte de publicare

Editorul github.dev permite editarea codului. Pentru a vedea aplicația în timp ce lucrați, puteți folosi direct **GitHub Codespaces**. Dacă ați început în github.dev, faceți mai întâi **Commit & Push**.

1. Deschideți linkul Codespaces din tabel, verificați ramura și selectați **Create codespace**. Ulterior, redeschideți mediul existent din [lista de Codespaces](https://github.com/codespaces). Dacă ați modificat ramura în alt editor, sincronizați întâi schimbările.
2. La crearea mediului, GitHub instalează pachetele și generează tipurile. La pornire se lansează serverul. În **Ports**, apăsați pe globul de lângă **5173**. Păstrați portul privat.
3. Ar trebui să vedeți „Conexiune activă”. Dacă serverul nu pornește, verificați jurnalul cu `cat /tmp/pasaport-vite.log` în terminalul web. Îl puteți reporni cu `bash .devcontainer/start.sh`.
4. Înainte de integrare, verificați prin `npm test`, `npm run lint` și `npm run build`. Faceți commit și trimiteți modificările prin **Sync Changes** sau **Push**. Opriți mediul când terminați pentru a economisi orele incluse în cont.

### Publicarea pe Cloudflare

Deschideți un pull request din [ui/navigation](https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/compare/main...ui/navigation) sau [ui/home](https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/compare/main...ui/home) către `main`. Verificați împreună schimbările înainte de integrare.

Cloudflare publică actualizările din `main` la [adresa demo-ului pe telefon](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev). Proiectul de pe GitHub e privat, iar demonstrația este publică. Țineți capturile private, codurile QR reale, cheile și datele personale în afara aplicației și a istoricului Git.

## Verificarea tehnică

- `GET /api/health` returnează `ok`, `service` și ora UTC a Worker-ului. Frontendul și API-ul folosesc aceeași adresă.
- `npm run preview` pornește local versiunea compilată. `npm run cf-typegen` regenerează tipurile după schimbarea configurației Worker-ului.
- În Workers Builds folosiți `npm run build` pentru compilare și `npx wrangler deploy` pentru publicare. Pluginul Cloudflare pentru Vite generează configurația de publicare.
- Etapa următoare folosește date de test. Vom conecta Cloudflare D1 când stabilim structura misiunilor și a recompenselor.

## Contribuții

Echipa The Doctors. Configurarea inițială, ecranul de test și verificările API au fost realizate cu ajutorul OpenAI Codex și al șablonului oficial React pentru Cloudflare Workers. Prototipul este independent de sistemele NIBIRU.
