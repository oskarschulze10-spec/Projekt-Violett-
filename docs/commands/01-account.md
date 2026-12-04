# ACCOUNT — Menü 1

**Aufruf:** `#menu1`

**Design:** nummerierte Menükarte mit Account-Symbol; Befehle liefern Text,
Statusübersichten oder die gestaltete Violette-Karte.
**Quelle:** `commands/index.js`, `commands/account/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#register <name>` | Namen für Violette registrieren | Textbestätigung | Nur in einer Gruppe und nach Datenschutzannahme. `<name>` muss 2–40 Zeichen lang sein; eine verifizierte Telefonnummer und WhatsApp-LID müssen verfügbar sein. |
| `#dsgvo [accept\|akzeptieren]` | Datenschutzhinweis anzeigen/annehmen | Mehrzeiliger Datenschutzhinweis, danach Bestätigung | Ohne Argument wird der Hinweis angezeigt. Mit `accept` oder `akzeptieren` wird die Zustimmung gespeichert. Nur in Gruppen; anschließend mit `#register <name>` registrieren. |
| `#profile` | Eigenes PV-Profil anzeigen | Kompakte Textübersicht | Zeigt Anzeigename, Teamrang, SES-Guthaben und VIP-Status. Kein Argument. |
| `#account` | Account-Übersicht anzeigen | Textübersicht | Zeigt Name, eigene Nummer, SES-Wallet, Bankkonto und 18+-Status. Kein Argument. |
| `#privacy` | Datenschutzstatus anzeigen | Textstatus | Zeigt, ob die aktuelle Datenschutzhinweis-Version angenommen wurde und wie Kontodaten gelöscht werden. Kein Argument. |
| `#deleteaccount` | Eigene Accountdaten löschen | Textbestätigung | Löscht die eigenen gespeicherten Nutzerdaten und Aufgabenliste. Kein Argument; danach ist erneute Zustimmung und Registrierung nötig. |
| `#usertodo add <Aufgabe>` | Persönliche Aufgabe hinzufügen | Aufgabenbestätigung | Speichert eine Aufgabe für den eigenen Account. |
| `#usertodo list` | Aufgaben anzeigen | Checklisten-Text | Listet Aufgaben mit ID und Erledigt-Status. `list` ist auch die Standardaktion ohne Argument. |
| `#usertodo done <ID>` | Aufgabe abschließen | Textbestätigung | Markiert die Aufgabe mit der angegebenen ID als erledigt. |
| `#usertodo clear` | Aufgabenliste leeren | Textbestätigung | Entfernt die eigenen Aufgaben. |
| `#me` | Eigene Violette-Karte anzeigen | Gerahmte Profilkarte mit Rang, SES, Registrierung, VIP und LID | Kein Argument. |
