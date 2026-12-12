# The Doctors · Pașaport

[Deschide demo-ul pe telefon](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/) · [Profil](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/profile) · [Pașaport](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/pasaport)

Prototip independent pentru Hackstage 2026, în React și TypeScript pe Cloudflare Workers. Evenimentele și prețurile sunt fictive. Folosiți date de test.

## Ce putem arăta

1. În **Acasă**, căutați „Galaxia”. Urmați **Adaugă în coș → Simulează comanda → Biletele mele**. Biletele există doar în fila curentă. Aplicația nu procesează plăți și nu emite bilete reale.
2. În **Locații**, alegeți **Nibiru Arena** pentru programul său. În **Calendar** apar toate evenimentele în ordine. Locațiile sunt prezentate ca listă.
3. În **Profil → Pașaportul meu**, apăsați **Deschide pașaportul**. Pe pagina 5 apar toate ștampilele obținute. Preferințele din carnet se resetează la redeschidere. Soldul și ștampilele se păstrează în Cloudflare D1.
4. Numele de test, emailul, tema și limba meniului se păstrează în browser. **Deconectează-te** resetează profilul local și biletele. Pașaportul folosește un vizitator fictiv separat. Unele opțiuni din profil sunt doar ilustrative.

## Cele cinci misiuni din Quests

1. Deschideți [afișul Luno](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/luno) pe laptop. Scanați codul cu camera telefonului sau deschideți [misiunea direct](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/adventures/luno/LUNO27). Apăsați **Confirmă vizita** și apoi **Vezi pașaportul**.
2. Pe pagina **5 / 5** apare ștampila Luno. Reîncărcați pagina și verificați că soldul se păstrează. Același pașaport poate primi o singură recompensă de la fiecare misiune.
3. Continuați în [Quests](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/adventures). Dacă sunteți în afara festivalului, apăsați **Du-mă în NIBIRU**.

| Misiune | Ce faceți în demo | XP | Monede |
| --- | --- | ---: | ---: |
| Luno Bistro | Scanați afișul sau introduceți `LUNO27` | 50 | 10 |
| Roata | Răspundeți `roata` la ghicitoare | 40 | 8 |
| Hype Play | Apăsați **Pornește spre zonă (demo)** | 60 | 12 |
| Berăria | Introduceți parola `ORBITA` | 50 | 10 |
| Arena | Alegeți **Nibiru Arena** | 30 | 6 |

La fiecare 100 XP creșteți cu un nivel. După cele cinci misiuni aveți 230 XP, 46 de monede și nivelul 3. Cu bonusul Promenada ajungeți la 280 XP și 56 de monede. La nivelurile 2 și 3 se deblochează câte un [voucher demonstrativ](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/profile/vouchers). Voucherele nu pot fi folosite la comercianți. Intrarea, traseul spre Hype Play și aglomerația afișată sunt simulate.

Folosiți același browser și aceeași adresă Cloudflare pentru toate misiunile. Soldul fictiv din vechea versiune Quests nu se importă. Ștampila Promenada deja salvată în D1 se păstrează.

## Ștampila bonus · Promenada

1. Deschideți [afișul QR](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/promenada) pe laptop. Puteți și să-l imprimați.
2. Scanați cu telefonul sau folosiți [linkul direct](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/misiune/promenada-p7x3k9). Apăsați **Revendică recompensa** și apoi **Vezi pașaportul**.
3. Prima revendicare adaugă **50 XP și 10 monede** la soldul existent. Deschideți carnetul și mergeți la pagina **5 / 5**. La o nouă scanare în același browser apare „Ai deja această ștampilă.” Soldul rămâne același.

Ambele afișe folosesc coduri QR statice de demonstrație. Oricine are linkul poate deschide misiunea. Nu verificăm prezența fizică sau poziția GPS. Un cookie anonim, valabil 30 de zile de la emitere, leagă browserul de pașaport. Un alt browser, ștergerea cookie-ului sau expirarea lui duc la un pașaport nou. Deconectarea din profilul fictiv nu șterge ștampilele. Expirarea cookie-ului nu șterge automat înregistrările din D1.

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
3. Ar trebui să vedeți „Festivaluri 2027” și „DEMO”. Dacă pagina rămâne albă sau afișează 502 ori 503, urmați pașii de mai jos.
4. Înainte de integrare, verificați prin `npm test`, `npm run lint` și `npm run build`. Faceți commit și trimiteți modificările prin **Sync Changes** sau **Push**. Opriți mediul când terminați pentru a economisi orele incluse în cont.

### Ecran alb sau eroare la deschiderea portului 5173

1. În terminalul din Codespace-ul propriu, rulați `bash .devcontainer/start.sh --restart`. Dacă tocmai ați creat mediul, așteptați să se termine instalarea pachetelor.
2. După mesajul „Gata. React și API răspund pe portul 5173.”, apăsați pe linkul afișat sau deschideți **Ports → 5173 → Open in Browser**. Folosiți contul GitHub care deține acel Codespace. Fiecare editor are adresa sa privată.
3. Dacă portul lipsește, în **Ports → Add Port** scrieți `5173`. Păstrați protocolul intern HTTP și vizibilitatea Private. Pentru a arăta demo-ul colegilor folosiți [linkul Cloudflare](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/).
4. Dacă verificarea eșuează, citiți ultimele mesaje din terminal. Pentru jurnal folosiți `tail -n 25 /tmp/pasaport-vite.log`. Nu trimiteți parole sau tokenuri.

### Sincronizarea unui Codespace existent

În terminalul web, rulați `git status --short --branch`. Dacă aveți fișiere în lucru, salvați-le pe ramura proprie înainte de sincronizare. Folosiți comanda corespunzătoare numai dacă sunteți pe ramura indicată și nu aveți modificări locale.

- Andrei pe `ui/home` rulează `git pull --ff-only origin ui/home && bash .devcontainer/start.sh`.
- Roberto pe `ui/navigation` rulează `git pull --ff-only origin ui/navigation && bash .devcontainer/start.sh --restart`.

Dacă Git anunță un conflict sau ramuri divergente, opriți sincronizarea și verificați împreună schimbările. Evitați comenzile care șterg modificări sau rescriu istoricul.

### Sincronizarea automată a frontendului

1. Andrei lucrează pe `ui/home`. Într-un Codespace deja deschis, după instalarea automatizării, aduce prima dată modificarea cu `git pull --ff-only origin ui/home` dacă nu are schimbări locale. Pentru actualizările lui ulterioare folosește **Commit & Push**. O simplă salvare pe laptop rămâne locală.
2. [Sincronizare frontend](https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/actions/workflows/sync-home.yml) verifică automat cele două combinații cu `npm test`, `npm run lint` și `npm run build`. Dacă trec, GitHub actualizează împreună `main` și `ui/navigation`. Modificările proprii ale lui Roberto de pe `ui/navigation` rămân pe ramura lui până la integrarea separată prin [pull request](https://github.com/robertoprajovschi09-alt/THE-DOCTORS---PROJECT/compare/main...ui/navigation).
3. În Codespace-ul activ al lui Roberto, scriptul de pornire verifică `ui/navigation` la aproximativ 35 de secunde. Aduce automat modificările când copia locală poate avansa fără conflicte. Puteți vedea ultima stare cu `tail -n 3 /tmp/pasaport-sync.log`. Dacă s-au schimbat pachetele sau migrările, urmați instrucțiunile din jurnal.
4. Dacă un test eșuează sau apare un conflict, verificați ultima rulare din Actions. Corectați cauza și trimiteți un nou commit sau alegeți **Run workflow** pe `main`. Dacă doar Codespace-ul a rămas în urmă, verificați `git status`. Lucrul local nesincronizat pune actualizarea pe pauză. Nu folosiți push forțat.

### Publicarea pe Cloudflare

Cloudflare publică actualizările din `main` la [adresa demo-ului pe telefon](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev). Proiectul de pe GitHub e privat, iar demonstrația este publică. Țineți capturile private, codurile QR reale, cheile și datele personale în afara aplicației și a istoricului Git.

## Verificarea tehnică

- `GET /api/home` livrează catalogul de test din [homeData.ts](src/home/homeData.ts). Frontendul include aceeași copie, pentru situațiile când cererea eșuează.
- [Pașaportul](src/passport/Passport.tsx) încarcă [macheta HTML](mockups/pasaport-nibiru.html) într-un cadru izolat. Cadrul primește doar datele pentru afișaj. Quests și carnetul folosesc același sold și aceleași șase ștampile.
- Cardurile de festival folosesc titluri și gradiente. Fontul Inter este inclus cu [licența sa](public/fonts/Inter-LICENSE.txt).
- `GET /api/health` returnează `ok`, `service` și ora UTC a Worker-ului. Frontendul și API-ul folosesc aceeași adresă.
- `npm run preview` pornește local versiunea compilată. `npm run cf-typegen` regenerează tipurile după schimbarea configurației Worker-ului.
- În Workers Builds folosiți `npm run build` pentru compilare și `npx wrangler deploy` pentru publicare. Pluginul Cloudflare pentru Vite generează configurația de publicare.
- `GET /api/passport` inițializează cookie-ul HttpOnly și citește soldul, nivelul și ștampilele. Pentru cele cinci misiuni, `POST /api/quests/:id/claim` cere sesiunea și un corp JSON de forma `{"answer":"LUNO27"}`. Identificatorii sunt `luno`, `roata`, `hype`, `parola` și `quiz`. `POST /api/quests/promenada/claim` cere sesiunea și codul din antetul `X-Quest-Code`. [Worker-ul](worker/passport.ts) verifică răspunsul și stabilește recompensa conform [regulilor comune](src/passport/rules.ts). Cheia primară compusă permite o singură înregistrare pentru fiecare pereche pașaport–misiune.
- Tabelul [quest_claims](migrations/0001_quest_claims.sql) păstrează amprenta SHA-256 a identificatorului aleatoriu, misiunea, XP, monedele și ora UTC. Baza demo este `the-doctors-pasaport`, conectată prin `PASAPORT_DB`.
- Codespaces aplică automat migrarea locală la pornirea serverului. La pornirea manuală rulați `npx wrangler d1 migrations apply PASAPORT_DB --local` înainte de `npm run dev`. Testați în același browser pe calea `/#/misiune/promenada-p7x3k9` a portului 5173. Pentru Luno folosiți `/#/adventures/luno/LUNO27` pe același port. Afișele QR trimit mereu la demo-ul public. Fiecare Codespace are propriile date de test.
- `npm test` folosește un emulator D1 separat pentru a verifica inclusiv șase revendicări simultane. Pentru un mediu nou pe Cloudflare, aplicați migrarea în baza potrivită înainte de prima publicare.

## Contribuții

Echipa The Doctors. Andrei a pregătit interfața cu Claude. Pentru configurarea proiectului, integrare și teste am folosit OpenAI Codex și șablonul React pentru Cloudflare Workers. Demo-ul este independent de sistemele NIBIRU.
