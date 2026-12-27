# SnapPlay
Statische Web-App (ES-Module, three.js), kein Build nötig. Start: `npx http-server public -p 8080` und http://localhost:8080 öffnen.

- `public/js/packs.js` Übungsbausteine (choice, pairs, order, word, sort, number, fix, multi, fill, pyr) und Prüfung der KI-Antworten. `l: 'fr'` macht einen Baustein französisch, `z: 43` zeigt die Zahl als Zehnerstäbe
- `public/js/games.js` vierzehn Mechaniken und die Regie `direct()`
- `public/js/worlds.js` fünf Mottos: Farben, Bauplan, Geschichte. Ein neues Motto ist ein neuer Eintrag in `WORLDS` und ein Lied in `LIEDER` (`public/js/music.js`)
- `public/js/geo.js` Bauteile (Inseln, Treppen, Bäume, Gras), `js/life.js` Wesen, `js/post.js` Leuchten und Bildschliff
- `public/js/engine.js` Bühne, Himmel und «Die Welt faltet sich» (`wow()`), `js/paper.js` Faltung, `js/figures.js` Sammelfiguren, `js/audio.js` Geräusche und Vorlesen
- `public/js/music.js` Lieder der Welten und die Klanglagen: leise beim Lesen, ruhiger Puls beim Rechnen, volle Musik beim Staunen. Warum so: `docs/lernumfeld.md`
- `public/js/main.js` Ablauf, Stapel für mehrere Blätter (`collect()`, höchstens 10 Seiten), Meisterflug und Einstellungen, `js/book.js` Album, Logbuch und Fliegerwerkstatt
- `public/js/ai.js` Blatt lesen. In Claude direkt, sonst über `api/ki.js`. Die Aufträge an die KI stehen in `public/js/prompts.js`
- `public/js/docs.js` öffnet PDF, Word, PowerPoint, OpenDocument, RTF und Text direkt auf dem Gerät (PDF mit `public/lib/pdf*.js`, Mozilla pdf.js 4.10.38, Apache 2.0)
- `public/js/lang.js` Sprache der Oberfläche: automatisch oder fest auf Deutsch oder Französisch. Neue Texte auf Deutsch schreiben, in `tx('…')` packen und in `public/js/fr.js` übersetzen. Fehlt die Übersetzung, erscheint der deutsche Text
- `public/js/store.js` Fortschritt und Wiederholung nach 1, 3 und 7 Tagen, im Browser gespeichert
- `public/js/account.js` Eltern-Konto, Kinder und Abgleich mit der Datenbank
- `public/js/voice.js` Vorlesen mit der Stimme vom Server, sonst mit der besten Stimme des Geräts. `js/sprich.js` macht aus Zahlen, Brüchen und Rechenzeichen gesprochenen Text (Französisch mit septante, huitante, nonante)
- `api/stimme.js` spricht Sätze mit `stimme/sprecher.js`: ohne Anmeldung nur Wörter aus der App, Sätze aus eigenen Blättern nur für angemeldete Eltern. Kein fremder Dienst, kein Schlüssel. Prüfen mit `npm test`
- `stimme/modell/` Supertonic 3 von Supertone, Stimme F5, Gewichte mit `stimme/verkleinern.py` von 400 auf 100 MB verkleinert. Lizenz OpenRAIL-M (liegt bei): erlaubt den Einsatz, verlangt aber den Hinweis, dass die Stimme künstlich ist. Er steht in den Einstellungen und muss dort bleiben
- `api/config.js` gibt dem Browser Adresse und öffentlichen Schlüssel der Datenbank, `api/ki.js` ruft Claude auf (nur angemeldet, mit Tageslimit)
- `supabase/schema.sql` Tabellen, Zugriffsregeln und Tageslimit

## Einrichten auf Vercel
1. Repo in Vercel importieren, nichts ändern. `public/` wird ausgeliefert, `api/` wird zu Funktionen.
2. Supabase über den Vercel Marketplace verbinden. `SUPABASE_URL` und `SUPABASE_PUBLISHABLE_KEY` kommen automatisch.
3. `supabase/schema.sql` im SQL Editor von Supabase ausführen.
4. In Supabase unter Authentication → URL Configuration die Adresse der App als Site URL und als Redirect URL eintragen.
5. In Vercel `ANTHROPIC_API_KEY` setzen und neu deployen. Mit `CLAUDE_MODEL` lässt sich ein anderes Modell wählen (Vorgabe `claude-haiku-5-5`, genauer und deutlich teurer ist `claude-opus-5-6`).

Ohne Supabase und Schlüssel läuft die App auch, nur ohne Konto und eigene Blätter. Supabase verschickt ohne eigenen Mailserver (SMTP) nur Mails an Mitglieder des eigenen Supabase-Teams, höchstens 2 pro Stunde.

Die Vorlesestimme rechnet auf Vercel. Im Gratis-Tarif sind 4 Stunden Rechenzeit pro Monat dabei, das reicht für ungefähr 7000 neue Sätze. Sätze aus den eingebauten Übungen behält Vercel im Zwischenspeicher, jedes Gerät behält die letzten 500.
