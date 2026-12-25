# SnapPlay
Statische Web-App (ES-Module, three.js), kein Build nötig. Start: `npx http-server public -p 8080` und http://localhost:8080 öffnen.

- `public/js/packs.js` Übungsbausteine (choice, pairs, order, word, sort, number, fix, multi, fill, pyr) und Prüfung der KI-Antworten. `l: 'fr'` macht einen Baustein französisch, `z: 43` zeigt die Zahl als Zehnerstäbe
- `public/js/games.js` vierzehn Mechaniken und die Regie `direct()`
- `public/js/worlds.js` fünf Mottos: Farben, Bauplan, Klang, Geschichte. Ein neues Motto ist ein neuer Eintrag in `WORLDS`
- `public/js/geo.js` Bauteile (Inseln, Treppen, Bäume, Gras), `js/life.js` Wesen, `js/post.js` Leuchten und Bildschliff
- `public/js/engine.js` Bühne, Himmel und «Die Welt faltet sich» (`wow()`), `js/paper.js` Faltung, `js/figures.js` Sammelfiguren, `js/audio.js` Klang und Vorlesen
- `public/js/main.js` Ablauf, Meisterflug und Einstellungen, `js/book.js` Album, Logbuch und Fliegerwerkstatt
- `public/js/ai.js` Blatt lesen über Claude. Ausserhalb von Claude fehlt diese Verbindung: `scan()` und `items()` müssten dann einen eigenen Server aufrufen
- `public/js/docs.js` öffnet PDF, Word, PowerPoint, OpenDocument, RTF und Text direkt auf dem Gerät (PDF mit `public/lib/pdf*.js`, Mozilla pdf.js 4.10.38, Apache 2.0)
- `public/js/store.js` Fortschritt und Wiederholung nach 1, 3 und 7 Tagen, nur im Browser gespeichert
