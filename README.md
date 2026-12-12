# The Doctors · Pașaport

[Deschide demo-ul pe telefon](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/) · [Profil](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/profile) · [Pașaport](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/pasaport)

Prototip independent pentru Hackstage 2026, în React și TypeScript pe Cloudflare Workers. Evenimentele și prețurile sunt fictive. Folosiți date de test.

## Ce putem arăta

1. În **Acasă**, căutați „Galaxia”. Urmați **Adaugă în coș → Simulează comanda → Biletele mele**. Biletele există doar în fila curentă. Aplicația nu procesează plăți și nu emite bilete reale.
2. În [Locații](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/map), căutați **Nibiru Arena** și apăsați **Program**. În **Calendar** apar toate evenimentele în ordine.
3. În **Profil → Pașaportul meu**, apăsați **Deschide pașaportul**. Pe pagina 5 apar toate ștampilele obținute. Preferințele din carnet se păstrează în acest browser, separat pe profil. Soldul și ștampilele se păstrează în Cloudflare D1.
4. Numele de test, emailul, tema și limba meniului se păstrează în browser. **Deconectează-te** resetează profilul local și biletele. Pașaportul folosește un vizitator fictiv separat. Unele opțiuni din profil sunt doar ilustrative.

## Vizita mea și NIBIRU NOW

1. Pe un pașaport nou deschideți [Personalizează vizita](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/start). Alegeți **Prieteni → Gastronomie → Continuă → Sunt deja aici**. Păstrați grupul de 3 persoane. Data simulată pentru plan este 19 iulie 2027.
2. Pe **Acasă**, verificați **NIBIRU NOW → Taste the World**. În condițiile inițiale, prima oprire este LUNO. **Fă-mi planul** mai cere doar intervalul orar și bugetul. Dacă data a rămas nehotărâtă, o puteți alege aici.
3. Pentru a testa aglomerația, intrați în sesiunea operatorului prin QR din **Quests**, apoi reveniți pe **Acasă**. Pe laptop, selectați **LUNO → 100% → Aplică**. Recomandarea se actualizează la următoarea verificare, la circa 6 secunde. Pe pașaportul nou, **MAREA · Limonadă** apare în locul primei opriri și se schimbă și oferta din Weekly Shop. Atingeți **Taste the World** pentru detalii. Apăsați apoi pe opțiunea **Recomandat pentru tine** pentru a rezerva temporar locuri pentru toți trei.
4. Folosiți **Profil → Vizita mea** pentru a schimba răspunsurile sau a renunța la personalizare. **Mai târziu** permite accesul direct la aplicație. Răspunsurile rămân în browser. Cererea unei misiuni folosește dimensiunea grupului și, pentru radarul personalizat, prioritățile de quest. Aplicația nu cere GPS și nu acordă XP pentru completarea răspunsurilor.

## Trei vizitatori la aceeași ediție

Deschideți [Profiluri demo](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/demo) sau alegeți **Profil → Profiluri demo**. Selectați profilul înainte de a intra în sesiunea operatorului. Pentru a păstra profilul la scanare, folosiți scannerul din Quests în aceeași filă.

| Profil | Prima vizită | Sugestie inițială | Sold de pornire |
| --- | --- | --- | --- |
| Familia Popescu, 4 persoane | Plan Echilibrat, 19–20 iulie | Secret Planet · BUNZO | 100 XP și 20 de monede |
| Alex, o persoană | Fă-mi planul, 19 iulie | Beat the Game · CRISPO | 0 XP și 0 monede |
| Maria și David, 2 persoane | Plan Descoperire, 19–21 iulie | Summer Dump · SOLIA | 600 XP și 120 de monede |

1. În profilul lui Alex alegeți **Fă-mi planul → Completează pentru Alex → Construiește planul**. Schimbați varianta și deschideți traseul spre prima oprire. **Reia demonstrația** șterge doar planul lui Alex.
2. Pe profilul familiei, deschideți **Quests → Cere quest**. Radarul caută patru locuri. Pentru a arăta o redirecționare, intrați în sesiunea operatorului cu scannerul din Quests și închideți muzeul din panou. Cereți o nouă ofertă.
3. Cu Maria și David, deschideți **Weekly Shop**, confirmați oferta SOLIA de 20 de monede și verificați **Profil → Vouchere**. XP-ul rămâne la 600. Folosirea voucherului este simulată, o singură dată. La nivelul 5 se poate revendica gratuit accesul VIP în Nibiru Arena.
4. Alegeți **Schimbă profilul → Revino la profilul meu**. Contul inițial își păstrează soldul și progresul.

Calendarul folosește programul fictiv din iulie 2027. Planificatorul calculează opririle din ziua sosirii și prețurile pentru tot grupul. Artiștii apar separat pentru întreaga vizită. Biletele la concerte nu intră în total. Planul se adaptează disponibilității, fără să rezerve locuri.

Profilul activ este separat pe filă. Planurile, preferințele și favoritele sunt locale. Worker-ul acceptă în antetul `X-Nibiru-Demo` doar identificatorii din [lista de profiluri](src/demo/people.ts). El separă progresul în D1 printr-o amprentă a sesiunii și profilului. Soldurile de start sunt calculate pe server, fără ștampile, coduri sau vizite inventate. Niciun profil demo nu acordă beneficii reale. Stocul și timpul rămas în shop sunt ilustrative.

## Harta interactivă

1. Măriți harta cu două degete sau cu **+**. Atingeți un grup de puncte ca să vedeți locațiile din zonă. Căutați o locație, un festival ori un artist din programul Berăriei. Semnul de carte salvează locul în browser.
2. Căutați **SOLIA**, alegeți **Traseu** și schimbați punctul de plecare. Puteți trimite linkul traseului altui vizitator. [Exemplu de traseu de la Promenadă la Muzeul Planetelor](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/map?pin=museum&from=promenada).
3. Filtrați după **Quests** și deschideți o probă din fișa locului. Rezervarea începe la cererea ofertei. După acceptare, apăsați **Deschide harta** pentru traseul spre destinația misiunii.

Planul și traseele pietonale sunt orientative. Amplasamentele restaurantelor fictive sunt alese pentru demo. Ocuparea este simulată, iar punctul de plecare se alege manual, fără GPS.

## Harta aglomerației

1. Deschideți [panoul organizatorului](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/operator) pe laptop. Butonul roz **Sesiune** afișează codul QR. Scanați cu telefonul și apăsați **Intră în sesiune**. Un al doilea laptop cu propriul panou va avea o sesiune diferită.
2. Pe laptop, selectați **Muzeul Planetelor**. În **Recomandare**, lăsați **Secret Planet** și o persoană. Într-o sesiune nouă, muzeul este la 25% și apare pe traseul mov.
3. Apăsați **100%**. Harta previzualizează destinația **SOLIA**. Apăsați **Aplică** pentru a salva în sesiune. Pe un pașaport nou din acea sesiune selectați **Secret Planet → Cere quest → Accept → Deschide harta**. Urmăriți rezervarea și traseul. La final, folosiți **25% → Aplică** la muzeu pentru a readuce valoarea inițială.
4. Testați și alte grupuri de 1–6 persoane. Secțiunea **Recomandare** calculează prima oprire pentru un pașaport nou, fără preferințe sau refuzuri, și nu face rezervări. La **Beat the Game** și **Taste the World**, alegeți **Lasă radarul să aleagă** pentru recomandarea automată. Vizitatorii pot alege și manual un punct disponibil.

Harta folosește 16 zone de quest pe planul NIBIRU. Verde înseamnă 0–49%, galben 50–69%, portocaliu 70–89% și roșu 90–100%. Gri indică o zonă închisă. Rezervările active se adaugă la ocuparea simulată. Când nu mai încape nicio persoană, harta arată 100%. Radarul preferă o oprire sub 90% dacă este eligibilă. Nu oferă locuri într-o zonă închisă sau care nu poate primi întregul grup.

Harta organizatorului, harta vizitatorului și radarul din aceeași sesiune verifică datele la 6 secunde cât timp pagina este vizibilă. Cererile noi consultă direct disponibilitatea din D1. Schimbarea procentului păstrează invitațiile deja emise. Închiderea confirmată a zonei le anulează. Harta nu folosește date GPS și nu măsoară prezența fizică.

## Repetiția la Hackstage

[Quests](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/adventures) · [Panou operator](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/operator) · [Afișe A4](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/afise) · [Weekly Shop](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/#/shop)

1. Pe laptop, deschideți **Panou operator** și **Afișe QR** în două file. Tipăriți afișele de pe domeniul public. Cele din Codespaces folosesc adresa privată a acelui mediu.
2. Pe telefon, scanați codul sesiunii de pe laptop cu aplicația Cameră și apăsați **Intră în sesiune**. Puteți și să deschideți **Quests → Du-mă în NIBIRU** și să folosiți scanerul din pagină. Folosiți același browser pe tot traseul. Un pașaport revine unui singur browser și poate fi folosit în comun de grup.
3. Pentru repetiția de trei zile, pe un pașaport nou deschideți mai întâi **3 Days, 3 Worlds → Mod demo pentru prezentare → Simulează primele 2 zile**. Aplicația înscrie doar două date de test. Fără această opțiune, zilele sunt cele reale din România. Pentru o repetiție nouă folosiți un profil separat de browser. Păstrați fila deschisă dacă folosiți modul privat.
4. Scanați primul afiș, **Promenada**. Validați o dată pentru 50 XP și 10 monede. Dacă ați obținut deja ștampila, ea se păstrează.
5. Alegeți **Secret Planet → Cere quest**. În condițiile inițiale, prima destinație recomandată este Muzeul Planetelor. Apăsați **Nu acum**. În panoul operatorului marcați muzeul la 100% și apăsați **Aplică**. Cereți din nou misiunea, acceptați și urmați indiciul. Pentru o comparație independentă de refuz, folosiți două pașapoarte noi cu aceleași preferințe. Readuceți ocuparea la 25% pentru a putea termina traseul.
6. Comparați pe laptop ofertele, acceptările și validările. Vizitatorii din altă sesiune nu sunt afectați. Datele de ocupare și duratele sunt simulate. Numărul de validări numără etapele salvate, inclusiv cele scanate direct. Acești indicatori nu măsoară o scădere reală a aglomerației.

## Cele cinci serii

| Misiune | Probe | XP | Monede |
| --- | --- | ---: | ---: |
| Summer Dump | 3 puncte foto distincte. Colajul 1080 × 1920 este opțional și se compune pe telefon. | 100 | 20 |
| Secret Planet | 3 fragmente. Roata, muzeul și activarea SOLIA, în ordinea propusă de radar. | 150 | 30 |
| Beat the Game | O singură probă la baschet, padel, role, gaming sau tiroliană. | 150 | 30 |
| Taste the World | 3 coduri de la casă, câte unul pentru street food, băutură fără alcool și desert. Deblochează oferta BUNZO. | 200 | 40 |
| 3 Days, 3 Worlds | Food, aventură și spectacol în 3 zile diferite, în orice ordine. Deblochează Golden Ticket demo. | 350 | 70 |

- Pentru **Summer Dump** folosiți afișele The Planet, Sunset Spot, Neon Universe. Pentru **Secret Planet** folosiți Roata panoramică, Muzeul Planetelor și Standul SOLIA. Puteți scana cu telefonul, încărca o imagine cu QR sau introduce codul de sub acesta. Urmați oprirea acceptată. Fără rezervare, o scanare directă poate valida un punct.
- Pentru joc, produs sau spectacol, pe laptop alegeți activitatea ori produsul exact în **Validare la stand → Generează cod unic**. Codul este valabil zece minute, o singură dată. Demonstrația permite oricui să joace rolul operatorului și folosește bonuri fictive. Afișele statice nu atestă cumpărături sau prezență fizică.
- Misiunea de fidelitate rulează în fundal. Produsele contează la Food, muzeul și activitățile sportive sau gaming la Adventure, iar spectacolul la Entertainment. O probă contribuie și la seria sa, fără dublarea punctajului. Beneficiile și premiile au doar rol de demonstrație.
- **Cere quest** ține cont de locuri, mersul estimat, punctele vizitate, preferințe, gratuitate, grup și zonele închise. O ofertă rezervă 1–6 locuri timp de două minute. La acceptare, termenul se extinde la o oră pentru oprirea curentă. Refuzul, pauza, închiderea zonei sau expirarea eliberează locurile. Etapele deja obținute se păstrează.
- Nivelurile recomandă dificultatea. Pragurile sunt Vizitator 0, Explorator 100, Aventurier 300, Comandant 600 și Legendă NIBIRU 1.000 XP. Pe un pașaport nou, cele cinci serii și Promenada acordă 1.000 XP și 200 de monede înainte de cumpărături. Recompensele istorice rămân în sold și ștampilele vechi sunt în arhivă.
- Verificați **Pașaport → Deschide pașaportul → Vezi ștampilele**, apoi **Weekly Shop** și **Profil → Vouchere**. O achiziție debitează numai monede, cel mult o dată pe ofertă. Folosirea voucherului se simulează prin confirmare. Ediția magazinului este fixă. Nu are loc nicio tragere la sorți.
- Cookie-ul anonim este valabil 30 de zile de la emitere. Schimbarea browserului, ștergerea cookie-ului sau expirarea lui duc la un pașaport nou. Expirarea nu șterge automat datele din D1. Fotografiile rămân pe dispozitiv. Păstrarea lor după reîncărcare se activează opțional, iar publicarea este la alegere.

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
- `GET /api/passport` inițializează cookie-ul HttpOnly și întoarce progresul, soldul, oferta, zonele și voucherele. `POST /api/action` gestionează [acțiunile vizitatorului](src/passport/types.ts). Ruta anterioară pentru Promenada rămâne compatibilă. Cele cinci misiuni vechi au fost retrase.
- `GET /api/operator` deschide sesiunea de repetiție a acestui browser. `POST /api/operator` setează ocuparea sau programul și emite coduri de test. Panoul nu are autentificare comercială. Nu folosiți date de producție.
- [Schema suplimentară](worker/db.ts) se creează idempotent la inițializarea Worker-ului și păstrează tabelul vechi. [Validarea](worker/visits.ts) salvează proba și acordă recompensa în aceeași tranzacție. [Weekly Shop](worker/shop.ts) verifică soldul și eligibilitatea în aceeași operațiune care înscrie achiziția. Cloudflare D1 este singura sursă de recompense.
- Tabelul [quest_claims](migrations/0001_quest_claims.sql) păstrează amprenta SHA-256 a identificatorului aleatoriu, misiunea, XP, monedele și ora UTC. Baza demo este `the-doctors-pasaport`, conectată prin `PASAPORT_DB`.
- Codespaces aplică automat migrarea locală la pornirea serverului. La pornirea manuală rulați `npx wrangler d1 migrations apply PASAPORT_DB --local` înainte de `npm run dev`. Testați în același browser pe calea `/#/misiune/promenada-p7x3k9` a portului 5173. Pentru afișele locale folosiți `/#/afise` pe același port. Fiecare Codespace are propriile date de test.
- `npm test` folosește un emulator D1 separat pentru a verifica inclusiv șase revendicări simultane. Pentru un mediu nou pe Cloudflare, aplicați migrarea în baza potrivită înainte de prima publicare.

## Contribuții

Echipa The Doctors. Andrei a pregătit interfața cu Claude. Pentru configurarea proiectului, integrare și teste am folosit OpenAI Codex și șablonul React pentru Cloudflare Workers. Demo-ul este independent de sistemele NIBIRU.
