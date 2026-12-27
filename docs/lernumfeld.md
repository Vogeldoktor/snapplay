# Lernumfeld: wie viel Musik und Motto eine Aufgabe verträgt

Grundsatz: Solange eine Frage offen ist, tritt die Welt zurück. Nach der Antwort und zwischen den Stationen darf sie alles zeigen.

## Was die Forschung sagt

| Befund | Quelle | Folge in SnapPlay |
| --- | --- | --- |
| Kindergartenkinder (24) in einem stark dekorierten Raum: 42 statt 55 % richtige Antworten, 38,6 statt 28,4 % der Zeit abgelenkt | [Fisher, Godwin, Seltman 2014](https://www.cmu.edu/news/stories/archives/2014/may/may27_decoratedclassrooms.html) | Hintergrund verliert bei offener Frage Kontrast, Farbe und Tempo |
| In echten Klassenzimmern gewöhnten sich Kinder auch in 15 Wochen nicht an die Dekoration | [Godwin u. a. 2022](https://pubmed.ncbi.nlm.nih.gov/35122312/) (nur Zusammenfassung gelesen) | Die Ruhe gilt immer, nicht nur am Anfang |
| Interessantes ohne Bezug zum Stoff senkt den Lernerfolg (58 Studien, über 7500 Lernende) | [Sundar, Adesope 2020](https://news.wsu.edu/press-release/2020/03/19/seductive-details-inhibit-learning) | Tiere, Fakten und Geschichte nur ausserhalb der Fragen |
| Wechselnde Töne stören das Merken bei Kindern (7 bis 9 Jahre) so stark wie bei Erwachsenen, unerwartete Töne stören Kinder stärker | [Joseph u. a. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6634439) | Liegender Akkord statt Melodie, keine Überraschungsgeräusche |
| Musik mit Gesang schadet Lesen und Merken, ruhige Instrumentalmusik half und schadete nicht nachweisbar (Studierende) | [Souza, Barbosa 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10162369/) | Kein Gesang, beim Lesen und Merken fast still |
| Ruhige Musik: 10- bis 11-Jährige rechneten mehr Aufgaben (34,9 statt 27,3), nicht nachweisbar genauer. Aufwühlende Musik verschlechterte das Merken. Sehr kleine Gruppen | [Hallam, Price, Katsarou 2002](https://www.gwern.net/doc/music/music-distraction/2002-hallam.pdf) | Beim Rechnen ein leiser, gleichmässiger Puls |
| Bach- und Brunnengeräusche verbesserten bei 8- bis 12-Jährigen das Kurzzeitgedächtnis | [Shu, Ma 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6352165) | Jede Welt hat ein leises, gleichmässiges Naturrauschen |
| Fröhliche, vertraute Musik vor einer Aufgabe machte 5-Jährige ausdauernder und kreativer beim Zeichnen | [Schellenberg u. a. 2007](https://sites.utm.utoronto.ca/sites/sites.utm.utoronto.ca.glenn_website/files/download/PsychOfMusic2007.pdf) | Volle Musik vor dem Flug und in den Pausen |

Ob Musik hilft, ist von Kind zu Kind verschieden. Darum gibt es in den Einstellungen «Musik», «Nur Natur» und «Aus».

Nicht belegt, sondern abgeleitet: die genauen Lautstärken, Farbwerte und die Pause zur Halbzeit. Mit echten Kindern ist das noch nicht geprüft.

## So ist es gebaut

- `LAGEN` in `public/js/music.js`: `entdecken`, `atmen`, `rechnen`, `lesen`, `staunen`. `lageFor()` wählt nach Aufgabe: Sprache, Textaufgaben und Merkspiele bekommen `lesen`, reine Zahlenaufgaben `rechnen`.
- Bei offener Frage bleibt ein Akkord liegen. Jede richtige Antwort spielt den nächsten Takt des Lieds und wechselt den Akkord. Nach der Landung erklingt das Lied von vorn und ganz.
- Während vorgelesen wird, sinkt die Musik auf rund ein Viertel (Ereignis `sp:voice` auf `window`).
- `Engine.focusGoal` (0 bis 1) steuert die Ruhe im Bild, `U.uFocus` in `geo.js` gibt sie an die Materialien weiter. Spielobjekte mit `fog: false` bleiben klar.
- Zur Halbzeit eines Flugs gibt es einmal «Kurz staunen», falls die Welt sich nicht schon gefaltet hat.
