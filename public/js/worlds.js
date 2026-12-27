// Fünf Mottos. Jede Welt: Farben, Licht, Geschichte, Schwebeteilchen und Bewohner. Die Landschaften sind gerechnete Bilder (backdrop.js, places.js, blender/).
export const festive = (() => { const d = new Date(), m = d.getMonth(), t = d.getDate(); return m === 11 || (m === 0 && t < 7); })();
export const WORLDS = [
  {
    id: 'tiefsee', name: 'Tiefsee', font: "'Titan One'", accent: '#ff7a4d', accentInk: '#2b0d02', paper: '#f3fbf7', ink: '#06282e',
    sky: ['#2fd6e0', '#1656b8', '#1a2f8f'], fog: '#1a3f9c', sun: { d: [-.25, .95, -.35], c: '#c9fff0', r: .05 }, light: ['#d9fff4', 2.5, '#2a6f9a', 2.2, '#b8f5ff'], bodyDark: '#0b5560', body: '#7df5df',
    motto: 'Wo kein Licht hinkommt, leuchtet das Wissen selbst.',
    story: ['Unten ist es dunkel, und etwas knistert. Der Knüll war schon hier.', 'Die Quallen gehen an, sobald du etwas weisst. Bring Licht mit.', 'Am tiefsten Punkt liegt ein Blatt, das nie jemand entfaltet hat.'],
    dots: { color: '#d9fff6', size: .16, vy: .9, n: 220, op: .7 },
    life: [{ k: 'schwarm', name: 'Fischschwarm', fact: 'Im Schwarm folgt jeder Fisch seinen Nachbarn. Einen Chef gibt es nicht.', after: 0 }, { k: 'qualle', name: 'Leuchtqualle', fact: 'Quallen haben weder Herz noch Gehirn und schwimmen trotzdem seit über 500 Millionen Jahren.', after: 0 }, { k: 'wal', name: 'Blauwal', fact: 'Das Herz eines Blauwals wiegt rund 180 Kilo.', after: 1 }, { k: 'schildkroete', name: 'Meeresschildkröte', fact: 'Sie findet nach Jahren den Strand wieder, an dem sie geschlüpft ist.', after: 2 }, { k: 'manta', name: 'Manta', fact: 'Mantas haben das grösste Gehirn aller Fische.', after: 4 }],
  },
  {
    id: 'orbit', name: 'Orbit', font: "'Unbounded'", accent: '#ffc247', accentInk: '#2e1400', paper: '#fff6ee', ink: '#2b0f24',
    sky: ['#04051a', '#150a3a', '#4a1660'], fog: '#3a1658', sun: { d: [.55, .34, -.76], c: '#ffd9a0', r: .035 }, light: ['#fff0d6', 2.9, '#5a4aa8', 1.7, '#d8c8ff'], body: '#f09a6a', bodyDark: '#8c5bd0',
    motto: 'Hier oben fällt nichts herunter. Ausser der Groschen.',
    story: ['Zwischen den Inseln treibt zerknülltes Papier. Sehr viel davon.', 'Eine Station funkt eine Frage. Seit hundert Jahren hat niemand geantwortet.', 'Hinter dem Ringplaneten wartet er. Er ist gewachsen.'],
    dots: { color: '#ffe9cf', size: .13, vy: 0, n: 260, op: .8 },
    life: [{ k: 'astro', name: 'Astronautin', fact: 'Im All wachsen Menschen ein paar Zentimeter, weil sich die Wirbelsäule streckt.', after: 0 }, { k: 'komet', name: 'Komet', fact: 'Der Schweif eines Kometen zeigt immer von der Sonne weg.', after: 0 }, { k: 'station', name: 'Raumstation', fact: 'Die ISS umrundet die Erde in rund 90 Minuten.', after: 1 }, { k: 'qualle', name: 'Sternenqualle', fact: 'Die gibt es nur in SnapPlay. Echt ist: Bärtierchen haben einen Ausflug ins All überlebt.', after: 2 }, { k: 'sternwal', name: 'Sternenwal', fact: 'Der ist erfunden. Wahr ist: Im All trägt keine Luft den Schall, sein Lied bliebe stumm.', after: 4 }],
  },
  {
    id: 'urzeit', name: 'Urzeit', font: "'Bowlby One'", accent: '#d8321c', accentInk: '#fff4e0', paper: '#fff5dd', ink: '#2c1a0c',
    sky: ['#3f8fc0', '#ffb45e', '#ffe2a0'], fog: '#f2b46a', sun: { d: [-.3, .2, -.93], c: '#fff0b8', r: .06 }, light: ['#ffe2a8', 3.1, '#5f7a4a', 1.9, '#cfe6ff'], body: '#fff0cd', bodyDark: '#b98a52',
    motto: 'Millionen Jahre alt. Hausaufgaben gab es trotzdem schon.',
    story: ['Der Vulkan spuckt keine Asche. Er spuckt Papierfetzen.', 'Die Langhälse folgen dir. Sie wissen auch nicht, wohin.', 'Im Krater knistert es. Jemand hat dort alles Vergessene gesammelt.'],
    dots: { color: '#fff0a0', size: .13, vy: .25, n: 160, op: .9 },
    life: [{ k: 'langhals', name: 'Brachiosaurus', fact: 'Mit erhobenem Kopf war er so hoch wie ein vierstöckiges Haus.', after: 0 }, { k: 'flugsaurier', name: 'Flugsaurier', fact: 'Flugsaurier waren keine Dinosaurier, sondern nahe Verwandte.', after: 0 }, { k: 'trike', name: 'Triceratops', fact: 'Sein Schädel konnte über zwei Meter lang werden.', after: 1 }, { k: 'trex', name: 'Tyrannosaurus rex', fact: 'Seine längsten Zähne massen mit Wurzel rund 30 Zentimeter.', after: 2 }, { k: 'falter', name: 'Urfalter', fact: 'Schmetterlinge gab es schon, als noch Dinosaurier lebten.', after: 4 }],
  },
  {
    id: 'gipfel', name: 'Gipfel', font: "'Lilita One'", accent: '#e22b2b', accentInk: '#ffffff', paper: '#fffaf0', ink: '#10273f',
    sky: ['#2272d0', '#7cc0f0', '#ffd9c4'], fog: '#cfdcf0', sun: { d: [.42, .3, -.86], c: '#ffe2b8', r: .05 }, light: ['#fff0d0', 3.1, '#7aa860', 1.9, '#bfe0ff'], body: '#ffffff', bodyDark: '#9aa88a',
    motto: 'Dünne Luft, klarer Kopf.',
    story: ['Die Ballone hängen fest. In jedem Korb liegt eine ungelöste Aufgabe.', 'Der Steinbock kennt den Weg. Er zeigt ihn nur Leuten, die nachdenken.', 'Ganz oben rollt etwas Zerknülltes auf dich zu und wird zur Lawine.'],
    dots: { color: '#fffbe0', size: .1, vy: .2, n: 110, op: .8 },
    life: [{ k: 'ballon', name: 'Heissluftballon', fact: 'Er steigt, weil warme Luft leichter ist als kalte.', after: 0 }, { k: 'adler', name: 'Steinadler', fact: 'Seine Flügel spannen über zwei Meter.', after: 0 }, { k: 'murmel', name: 'Murmeltier', fact: 'Es verschläft rund ein halbes Jahr und wacht zwischendurch nur kurz auf.', after: 1 }, { k: 'steinbock', name: 'Steinbock', fact: 'In der Schweiz war er ausgerottet. 1911 wurden die ersten wieder ausgesetzt.', after: 2 }, { k: 'falter', name: 'Alpenfalter', fact: 'Auf den Flügeln von Schmetterlingen liegen winzige Schuppen, wie Dachziegel.', after: 4 }],
  },
  {
    id: 'nacht', name: 'Nachtstadt', font: "'Dela Gothic One'", accent: '#ffcf3f', accentInk: '#1d1a08', paper: '#fdf8e8', ink: '#0e2226',
    sky: ['#050b1e', '#13224f', '#e0508a'], fog: '#2a2458', sun: { d: [-.3, .42, -.86], c: '#ffeec0', r: .05 }, light: ['#9fb8ff', 1.5, '#ff6a8a', 1.7, '#5a78d8'], body: '#ffd873', bodyDark: '#6a3a68',
    motto: festive ? 'Es schneit über den Dächern, und in jedem Fenster brennt Licht.' : 'Hinter jedem Fenster brennt noch jemand über einer Aufgabe.',
    story: ['Auf den Dächern liegt Papier statt Regen. Folge der Katze.', 'Jedes gelbe Fenster ist eine Frage, die noch jemand offen hat.', 'Die ganze Stadt knistert. Er sitzt oben auf dem Turm.'],
    dots: festive ? { color: '#ffffff', size: .17, vy: -1.4, n: 420, op: .95 } : { color: '#ffd98a', size: .14, vy: .5, n: 150, op: .9 },
    life: [{ k: 'katze', name: 'Dachkatze', fact: 'Katzen genügt etwa ein Sechstel des Lichts, das Menschen zum Sehen brauchen.', after: 0 }, { k: 'bahn', name: 'Schwebebahn', fact: 'In Wuppertal hängt seit 1901 eine Bahn an ihrer Schiene.', after: 0 }, { k: 'eule', name: 'Eule', fact: 'Eulen können den Kopf rund 270 Grad drehen.', after: 1 }, { k: 'ballon', name: 'Lampionballon', fact: 'Papierlaternen steigen aus dem gleichen Grund wie Heissluftballone: warme Luft.', after: 2 }, { k: 'drache', name: 'Laternendrache', fact: 'Beim Drachentanz tragen viele Menschen einen Drachen an Stangen durch die Strassen.', after: 4 }],
  },
];
