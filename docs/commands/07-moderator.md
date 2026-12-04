# MODERATOR MENU — Menü 7

**Aufruf:** `#menu7`

**Zugriff:** Owner, Co-Owner und Moderatoren (einschließlich Bot_Designer und
GruppenOpfer).
**Design:** Team-Textmenü mit Moderationsbefehlen und join-Anfragen. Details zu
Verhalten und Voraussetzungen stehen bei den Einträgen; allgemeine
Gruppenmoderation siehe [Menü 4](04-group-moderation.md).
**Quelle:** `commands/index.js`, `commands/staff/index.js`,
`commands/team/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#warn @user [Grund]` | Nutzer verwarnen | Warnmeldung mit Grund und Zähler | Erwähne das Ziel; Grund optional. Nach drei Verwarnungen wird es entfernt, sofern der Bot Admin ist. |
| `#warnings @user` | Verwarnungen anzeigen | Liste mit Gründen oder Leerstatus | Erwähne das Ziel in der aktuellen Gruppe. |
| `#clearwarns @user` | Verwarnungen löschen | Textbestätigung | Erwähne das Ziel in der aktuellen Gruppe. |
| `#mute @user <Minuten>` | Nutzer zeitweise stummschalten | Textbestätigung mit Dauer | 1–10080 Minuten; Owner können nicht stummgeschaltet werden. |
| `#unmute @user` | Stummschaltung aufheben | Textbestätigung | Erwähne das Ziel in der aktuellen Gruppe. |
| `#kick @user` | Erwähnten Nutzer entfernen | Textbestätigung | Erwähne mindestens eine Person; Alias `#remove`. |
| `#antilink on\|off` | Gruppenlinks automatisch moderieren | Aktiv/Aus-Statuszeile | `status` kann ebenfalls als Argument übergeben werden. |
| `#antisticker on\|off` | Sticker automatisch moderieren | Aktiv/Aus-Statuszeile | `status` kann ebenfalls als Argument übergeben werden. |
| `#lock on\|off` | Gruppe sperren oder öffnen | Statusbestätigung | `on` lässt nur Admins schreiben; `off` öffnet die Gruppe. |
| `#slowmode <Sekunden>` | Gruppen-Slowmode setzen | Bestätigung mit Intervall | Ganze Zahl 0–3600; `0` schaltet den Slowmode aus. |
| `#tagall [Text]` | Alle Gruppenmitglieder erwähnen | Nachricht mit Erwähnungen | Optionaler Text wird vor der Erwähnungsliste ausgegeben. |
| `#approvejoin <ID>` | Join-Anfrage annehmen | Textbestätigung | Nimmt eine offene Anfrage mit der angegebenen ID an. |
| `#rejectjoin <ID>` | Join-Anfrage ablehnen | Textbestätigung | Lehnt eine offene Anfrage mit der angegebenen ID ab. |
| `#teamlist` | Teammitglieder anzeigen | Teamübersicht nach Rollen | Kein Argument. |
| `#modinfo [@Nutzer]` | Moderatorinformationen anzeigen | Textzeile mit Rolle | Zeigt eigene Rolle oder die einer erwähnten Person. |
