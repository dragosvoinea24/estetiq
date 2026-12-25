# ESTETIQ FIT v2

Versiune statică nouă, curată, pregătită pentru GitHub Pages și domeniul `estetiq.fit`.
Acest folder este un livrabil local pentru aprobare. Nu a fost publicat și nu a fost trimis prin push.

## Pagini

- `index.html` — pagina principală scurtă premium „Am fost acolo.”
- `progress-check.html` — PROGRESS CHECK, 12 întrebări, rezultat pe 4 zone și plan de 7 zile; răspunsurile rămân local.
- `login.html` — autentificare, resetare parolă și alegerea unei parole noi după linkul de recuperare.
- `cont.html` — creare cont cu confirmare email și administrarea profilului propriu.
- `dashboard.html` — profil, programe și articole citite din Supabase, filtrate prin RLS.
- `404.html` — pagină de eroare în identitatea ESTETIQ FIT.

## Configurare Supabase

1. Deschide `assets/js/config.js`.
2. Înlocuiește `REPLACE_WITH_SUPABASE_PUBLISHABLE_KEY` cu cheia **publishable** a proiectului Supabase.
3. Nu pune niciodată cheia secretă sau `service_role` în acest fișier, în GitHub sau în browser.
4. Verifică în Supabase Auth:
   - Site URL: `https://estetiq.fit`
   - Redirect URLs: producție și localhost pentru testare;
   - confirmare email activă;
   - parolă minim 8 caractere.
5. Testează cu un cont de test: înregistrare, confirmare, autentificare, resetare, profil, dashboard gratuit și dashboard premium.

Protecția reală este Row Level Security, server-side. Codul din browser nu trebuie tratat ca barieră de securitate.

## Testare locală

Din acest folder:

```bash
python3 scripts/check.py
python3 -m http.server 8000
```

Apoi deschide `http://localhost:8000/`.

Scriptul verifică structura HTML de bază, linkurile interne, sintaxa JavaScript, labelurile formularelor, contrastul principal, manifestul, sitemapul și absența secretelor evidente.

## Publicare recomandată

Publicarea se face doar după aprobarea lui Dragoș, pe branch separat și prin pull request.
Înainte de merge:

- completează cheia publishable;
- testează fluxurile Auth cu conturi de test;
- verifică redirecturile Supabase;
- curăță istoricul Git public de cheia veche expusă;
- elimină fișierele vechi moarte, checkoutul fals, codurile de reducere și imaginile fără consimțământ verificat;
- adaugă pagini legale dacă se colectează date sau se vând produse;
- implementează upgrade-ul premium doar într-un backend verificat la plată.

Detalii complete în `AUDIT-SI-RAPORT.md`.
