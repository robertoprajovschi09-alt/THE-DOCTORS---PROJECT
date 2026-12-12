# Pornire · The Doctors

Pentru a vedea aplicația, deschide [demo-ul Cloudflare](https://the-doctors-nibiru-demo.robertoprajovschi09.workers.dev/) pe telefon. Pentru a edita proiectul din GitHub, urmează [pașii pentru Codespaces](README.md#lucrăm-din-browser).

## Pornire locală opțională

Într-o copie nouă a proiectului, cu Node.js 24 și npm, rulează în directorul care conține `package.json` comenzile de mai jos.

```sh
npm ci
npm run cf-typegen
npm run dev
```

Deschide adresa afișată în terminal, de regulă [localhost pe portul 5173](http://localhost:5173/). Această adresă funcționează pe dispozitivul care rulează serverul. Pentru testare pe alt telefon folosește linkul public din prima secțiune.

## Verificări

```sh
npm test
npm run lint
npm run build
```

Cloudflare Workers Builds publică versiunea de pe `main`. Nu e nevoie de autentificare locală în Cloudflare pentru a lucra la interfață.
