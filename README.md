# 🎲 10.000 – Zehntausend Punkte-Tracker

Schlanke, tablet-optimierte Web-App zum Mitschreiben beim Würfelspiel **10.000** (Zehntausend / Farkle) für 1–4 Spieler.
Gewürfelt wird mit echten Würfeln am Tisch – die App übernimmt Punkte, Regeln und Spielstand.

## Features

- 1–4 Spieler mit eigenen Namen, Zielpunktzahl frei wählbar (Standard 10.000)
- Zug-Mechanik: Punkte „auf der Hand“ sammeln → **Punkte sichern** (aufs Konto) oder **Nullwurf** (Zug verloren)
- Hausregeln im Setup:
  - **Mindestpunkte pro Zug**: Aus / 350 / 500 / 1.000 – wahlweise in **jedem Zug** (darunter = Nullwurf) oder **nur zum Einstieg** (Konto eröffnen)
  - **Spielende**: Sofortiger Sieg oder Schlussrunde (die laufende Runde wird zu Ende gespielt – nur wer nach dem Auslöser noch dran ist, hat einen letzten Zug)
  - **Exakt treffen**: Überwurf verfällt wie ein Nullwurf
- **Rückgängig** für jeden einzelnen Schritt (auch nach Spielende)
- **Vollbild**-Button (Android, iPad, Desktop) – als Home-Bildschirm-App startet sie direkt randlos
- **Historie**: jedes beendete Spiel wird gespeichert – Siegbilanz pro Spieler (Heute / Alle) und Liste aller Spiele mit Punkten
- Spielstand wird automatisch im `localStorage` gespeichert (Reload-sicher)
- Sieger-Modal mit Platzierung und „Revanche mit gleichen Spielern“ (Startspieler rotiert)

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 22.

```bash
npm install
npm run dev        # Entwicklungsserver, auch im WLAN erreichbar (z. B. vom Tablet)
npm run build      # Produktions-Build nach dist/
npm run preview    # Produktions-Build lokal testen
```

`npm run dev` zeigt neben `localhost` auch eine Netzwerk-Adresse (z. B. `http://192.168.x.x:5173`) – die kannst du direkt auf dem Tablet öffnen.

## Auf GitHub Pages veröffentlichen

1. Auf GitHub ein neues, leeres Repository anlegen (z. B. `zehntausend`, ohne README).
2. Projekt pushen:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: 10.000 Würfelspiel-Tracker"
   git branch -M main
   git remote add origin https://github.com/<DEIN-USER>/zehntausend.git
   git push -u origin main
   ```
3. Im Repository: **Settings → Pages → Build and deployment → Source: GitHub Actions** auswählen.
4. Unter **Actions** läuft der Workflow „Deploy to GitHub Pages“. Falls er vor Schritt 3 schon gelaufen und fehlgeschlagen ist: Workflow öffnen → **Re-run all jobs**.
5. Fertig – die App ist erreichbar unter `https://<DEIN-USER>.github.io/zehntausend/`.

Jeder weitere Push auf `main` baut und veröffentlicht automatisch neu.

> Tipp fürs Tablet: Seite im Browser öffnen → „Zum Home-Bildschirm hinzufügen“. Dann startet die App im Vollbild.

## Tech-Stack

Vite · React · TypeScript · Tailwind CSS v4. Die gesamte Spiellogik steckt als reiner Reducer in [`src/game.ts`](src/game.ts).
`vite.config.ts` nutzt `base: './'`, damit die relativen Pfade unter jedem Repo-Namen funktionieren.
