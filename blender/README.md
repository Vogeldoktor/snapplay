# Welten und Bewohner rendern
Alle Bilder in `public/welten` sind mit Blender 5.3 (Cycles) aus diesen Skripten gerechnet. Es gibt keine fremden Modelle, Fotos oder Texturen.

```
pip install bpy==5.3.1 numpy scipy pillow
python3 blender/urzeit.py                                    # Vorschau, 560 px
python3 blender/urzeit.py --res 2048 --spp 24 --masks        # Endfassung, mit 4 Kernen etwa 10 bis 20 Minuten
python3 blender/tiere.py wal trex katze                      # einzelne Bewohner
python3 blender/pack.py blender/out . welten                 # zuschneiden, als WebP ablegen, Vorschaubilder schreiben
python3 blender/pack.py blender/out . wesen
```

- `lib.py` Werkzeugkasten: Rauschen, Felsen, Inseln, Bäume, Gräser, Materialien, Dunst, Ebenen-Rendern
- `tiefsee.py`, `orbit.py`, `urzeit.py`, `gipfel.py`, `nacht.py` je eine Welt. Jede besteht aus vier Ebenen: `sky`, `far`, `mid`, `near`
- `--masks` rechnet zusätzlich, wo Wasser (Rot), Wind (Grün) und Wasserfall oder Leuchten (Blau) wirken. Der Shader in `public/js/backdrop.js` bewegt genau diese Stellen
- `--only mid,near` rechnet nur einzelne Ebenen neu
- `pack.py` schreibt die Bilder im Hochformat (`h_`) und Querformat (`q_`)
- Wo die Bewohner stehen und wie sich jede Welt bewegt, steht in `public/js/places.js`
