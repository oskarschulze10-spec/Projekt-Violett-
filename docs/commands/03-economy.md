# ECONOMY — Menü 3

**Aufruf:** `#menu3`

**Design:** nummerierte Economy-Menüliste; Kontobewegungen, Shop- und
Bankaktionen antworten mit Textbestätigungen, Übersichten und Ranglisten.
Die Währung wird als **SeelenSplitter (SES)** angezeigt.
**Quelle:** `commands/index.js`, `commands/economy/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#daily` | Daily SES abholen | Textantwort mit Belohnung oder Cooldown | Einmal pro 24 Stunden; kein Argument. |
| `#weekly` | Weekly SES abholen | Textantwort mit Belohnung oder Cooldown | Einmal pro 7 Tage; kein Argument. |
| `#work` | Arbeiten und SES verdienen | Textantwort mit zufälligem Job und Belohnung | Einmal pro Stunde; kein Argument. |
| `#shop` | Economy-Shop anzeigen | Textliste der Items, Dorf-Freischaltung und aller 12 Aktien samt aktuellem Kurs | Zeigt verfügbare Shop-Angebote. Aktienkurse können sich stündlich ändern. |
| `#buy <item> [Menge]` | Economy-Shop-Item kaufen | Textbestätigung mit verbleibendem Guthaben | Normale Schlüssel z. B. `vip`, `luck`, `booster`; `goblindorf` schaltet das Dorf einmalig für 1000 SES frei; `aktie-<Symbol>` kauft zum aktuellen Kurs, optional mit Stückzahl, z. B. `#buy aktie-GEM 2`. |
| `#inventory` | Inventar und Economy-Vorteile anzeigen | Textübersicht | Zeigt Inventar, VIP-Status und Glückswert. Kein Argument. |
| `#überweisung @user <Betrag>` | SES an erwähnten Nutzer überweisen | Textbestätigung | Erwähne das Ziel und gib einen positiven ganzzahligen Betrag an. Aliase: `#transfer`, `#pay`. |
| `#bankkonto [bank]` | Bankkonto eröffnen oder anzeigen | Bankenliste oder Kontoübersicht | Ohne Konto: ohne Argument Bankangebote auflisten, mit Banknamen eröffnen. Mit vorhandenem Konto wird dessen Stand angezeigt. Alias: `#bank`. |
| `#bankeinzahlung <Betrag>` | SES auf das Bankkonto einzahlen | Textbestätigung | Benötigt ein Bankkonto und einen Betrag. Aliase: `#einzahlen`, `#depositbank`. |
| `#bankauszahlung <Betrag>` | SES vom Bankkonto auszahlen | Textbestätigung | Benötigt ein Bankkonto und einen Betrag. Aliase: `#auszahlen`, `#withdraw`. |
| `#banktransfer @user <Betrag>` | SES vom Bankkonto überweisen | Textbestätigung | Erwähne einen anderen Nutzer; beide Konten müssen ein Bankkonto besitzen. Aliase: `#banküberweisung`, `#bpay`. |
| `#top` | SES-Rangliste anzeigen | Rangliste der Top 10 | Zeigt registrierte Nutzer nach SES-Guthaben; Alias: `#leaderboard`. |
| `#interest` | Fällige Zinsen auszahlen | Textbestätigung oder Hinweis auf fehlende Fälligkeit | Zahlt fällige Anlagen einschließlich Zinsen aus. Kein Argument. |
| `#deposit <Betrag> [Tage]` | SES sicher anlegen | Textbestätigung | Betrag 10–100000 SES, Laufzeit 1–30 Tage; Standardlaufzeit 7 Tage. Gesamtlimit der Anlagen: 500000 SES. |
| `#economy` | Economy-Übersicht anzeigen | Kompakte Textübersicht | Zeigt Guthaben, Anlagen, Aktienbestand, Goblin-Dorf-Ertrag und Items. Kein Argument. |
| `#aktien [buy\|sell <Symbol> <Menge>]` | Fiktive Aktienkurse und eigenes Portfolio anzeigen oder handeln | Kursliste aller 12 Aktien, danach Portfolio und Kauf-/Verkaufsnutzung | Nur virtuelle SES. Kurse bewegen sich höchstens einmal pro Stunde und bleiben in einem begrenzten Bereich. Symbole mit `#aktie` anzeigen; Kauf/Verkauf benötigt Symbol und ganzzahlige Stückzahl. |
| `#aktie <Symbol>` | Einzelnen fiktiven Aktienkurs und eigenen Bestand anzeigen | Kurs- und Positionsübersicht | Symbol angeben, z. B. `GEM`; alle 12 Symbole zeigt `#aktien`. |
| `#goblindorf [upgrade\|abholen]` | Passiven Goblin-Dorf-Ertrag anzeigen, verbessern oder abholen | Dorfstufe, SES pro Stunde und abholbarer Ertrag | Erst nach einmaligem Shop-Kauf `#buy goblindorf` nutzbar. Ohne Argument Status. `upgrade` erhöht die Stufe bis 10; jede Stufe verdient linear 100.000 SES/Stunde (Stufe 10: 1.000.000 SES/Stunde). Upgrade auf Stufe `n` kostet `50.000 × (n − 1)²` SES. `abholen` zahlt den unbegrenzt angesammelten Ertrag aus. |
| `#abholen` | Goblin-Ertrag aus den Höhlen abholen | SES-Auszahlung und verbleibender Zeitrest | Erst nach Kauf des Goblin-Dorfs nutzbar. Zahlt den seit der letzten Abholung aufgelaufenen Dorf-Ertrag aus; doppelte Abholung zahlt nicht erneut aus. |
