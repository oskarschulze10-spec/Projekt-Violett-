# CO-OWNER MENU — Menü 8

**Aufruf:** `#menu8`

**Zugriff:** Co-Owner und Owner.
**Design:** nummerierte Rollenmenüliste. Menü- und Statusbefehle antworten mit
Textübersichten; Gruppenanfragen und Konfigurationen werden bestätigt.
**Quelle:** `commands/index.js`, `commands/staff/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#modmenu` | Moderator-Menü öffnen | Team-Textliste mit Moderation und Join-Anfragen | Kein Argument; zeigt Moderatorwerkzeuge. |
| `#supportmenu` | Support-Menü öffnen | Team-Textliste mit Ticket- und Teamwerkzeugen | Kein Argument; zeigt Supportwerkzeuge. |
| `#community` | Community-Statistiken und Allianzpartner anzeigen | Gerahmte Community-Übersicht | Kein Argument. |
| `#alliance add [Name]` | Allianzpartner hinzufügen | Bestätigung | In der Partnergruppe ausführen; optional einen Anzeigenamen angeben. |
| `#alliance remove` | Allianzpartner entfernen | Bestätigung | In der Partnergruppe ausführen. |
| `#alliance list` | Allianzpartner anzeigen | Liste mit Namen und Einladungslink/ID | Kein weiteres Argument. |
| `#approvejoin <ID>` | Join-Anfrage annehmen | Textbestätigung | Nimmt die offene Anfrage mit dieser ID an. |
| `#rejectjoin <ID>` | Join-Anfrage ablehnen | Textbestätigung | Lehnt die offene Anfrage mit dieser ID ab. |
| `#setjoingroup [Gruppen-ID]` | Gruppe für Join-Anfragen festlegen | Textbestätigung | In der Zielgruppe ausführen oder deren Gruppen-ID angeben. |
| `#setsupportgroup [Gruppen-ID]` | Gruppe für Support-Tickets festlegen | Textbestätigung | In der Zielgruppe ausführen oder deren Gruppen-ID angeben. |
