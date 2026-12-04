# GROUP MODERATION — Menü 4

**Aufruf:** `#menu4`

**Zugriff:** Owner, Co-Owner und Moderatoren (einschließlich Bot_Designer und
GruppenOpfer); Befehle wirken in der aktuellen WhatsApp-Gruppe.
**Design:** nummerierte Moderationsliste mit Bestätigungstexten, Warnungslisten
und Gruppenstatus. Für Aktionen, die WhatsApp-Adminrechte benötigen, muss auch
der Bot Gruppenadmin sein.
**Quelle:** `commands/index.js`, `commands/moderation/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#kick @user` | Erwähnten Nutzer entfernen | Textbestätigung | Erwähne eine oder mehrere Personen. Alias: `#remove`. |
| `#warn @user [Grund]` | Nutzer verwarnen | Warnmeldung mit Grund und Zähler | Erwähne das Ziel; Grund optional. Nach drei Verwarnungen wird der Nutzer entfernt, sofern der Bot Admin ist. |
| `#warnings @user` | Verwarnungen anzeigen | Liste mit Gründen oder Hinweis, dass keine bestehen | Erwähne das Ziel. |
| `#clearwarns @user` | Verwarnungen löschen | Textbestätigung | Erwähne das Ziel; löscht dessen Verwarnungen in der aktuellen Gruppe. |
| `#mute @user <Minuten>` | Nutzer zeitweise stummschalten | Textbestätigung mit Dauer | Dauer 1–10080 Minuten; Owner können nicht stummgeschaltet werden. |
| `#unmute @user` | Stummschaltung aufheben | Textbestätigung | Erwähne das Ziel. |
| `#antilink on\|off` | Gruppenlinks automatisch moderieren | Statuszeile mit AKTIV/AUS | Schaltet Linkmoderation um. `status` ist ebenfalls als Argument möglich: `#antilink status`. |
| `#antisticker on\|off` | Sticker automatisch moderieren | Statuszeile mit AKTIV/AUS | Schaltet Sticker-Moderation um. `status` ist ebenfalls möglich. |
| `#promote @user` | Erwähnten Nutzer zum Admin machen | Textbestätigung | Erwähne eine oder mehrere Personen. Bot muss Admin sein. |
| `#demote @user` | Adminrechte entziehen | Textbestätigung | Erwähne eine oder mehrere Personen. Bot muss Admin sein. |
| `#tagall [Text]` | Alle Gruppenmitglieder erwähnen | Nachricht mit Erwähnungen aller Mitglieder | Optionaler Text steht oberhalb der Erwähnungen; ohne Text beginnt die Nachricht mit „📢 Alle“. Der Handler prüft, dass der Bot Admin ist, aber nicht zusätzlich eine Moderatorrolle. |
| `#lock on\|off` | Gruppe sperren oder öffnen | Statusbestätigung mit Schloss-Symbol | `on` beschränkt das Schreiben auf Admins; `off` öffnet die Gruppe wieder. Bot muss Admin sein. |
| `#slowmode <Sekunden>` | Gruppen-Slowmode setzen | Bestätigung mit Intervall oder Deaktivierung | Ganzzahl von 0 bis 3600; `0` deaktiviert den Slowmode. Bei aktivem Slowmode sind Team und Bot-Befehle ausgenommen. |
| `#clear` | Aktuelle Nachricht löschen | Löschbestätigung | Löscht die Nachricht, auf die der Befehl angewendet wird. Bot muss Admin sein. |
