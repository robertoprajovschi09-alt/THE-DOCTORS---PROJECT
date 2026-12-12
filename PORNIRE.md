# Pașaportul Nibiru · frontend (The Doctors)

React 19 + TypeScript + Vite, servit de un Cloudflare Worker (`worker/index.ts`).

## Ce conține

- `src/` — interfața NIBIRU: Home (`src/home`), Contul meu (`src/profile`), bara de jos (`src/shell`), componente și pictograme (`src/ui`), culori și font (`src/ui/tokens.css`).
- `mockups/pasaport-nibiru.html` — mockup-ul pașaportului, separat de aplicație. Se deschide direct în browser (dublu-click).
- `worker/index.ts` — Worker-ul Cloudflare (`/api/health`).
- `tests/` — testele Worker-ului.

Fontul Inter se încarcă de la Google Fonts (`src/ui/tokens.css`), deci fonturile cer internet. Pictogramele sunt SVG în cod (`src/ui/icons.tsx`); nu există imagini separate în afară de `public/favicon.svg`.

## Pornire

Necesită Node.js 22 sau mai nou.

```
npm install
npm run dev
```

Dacă npm (versiunea 11 sau mai nouă) spune că a blocat scripturile de instalare pentru `esbuild` și `workerd`, aprobă-le o dată, altfel `npm run build` nu merge:

```
npm install-scripts approve esbuild workerd
npm rebuild esbuild workerd
```

Deschide adresa afișată (de obicei http://localhost:5173). Interfața e gândită pentru telefon: în browser folosește modul mobil (≈390 px lățime).

## Verificări și build

```
npm test         # testele Worker-ului
npm run lint     # oxlint
npm run build    # wrangler types + tsc + vite build -> dist/
```

## Cloudflare

`npm run deploy` construiește și publică cu Wrangler (cere `npx wrangler login`). În echipă, deploy-ul se face prin Workers Builds la push pe `main`. Nu sunt incluse chei, parole sau fișiere `.env` / `.dev.vars`.

Toate datele din demo (nume, artiști, evenimente) sunt fictive.
