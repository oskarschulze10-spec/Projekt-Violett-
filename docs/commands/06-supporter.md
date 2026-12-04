# SUPPORTER MENU — Menü 6

**Aufruf:** `#menu6`

**Zugriff:** Support-Team und höhere Rollen.
**Design:** nummerierte Teamliste. Ticketantworten gehen als private Nachricht
an den Anfragenden; Teamübersichten sind kompakte Textantworten.
**Quelle:** `commands/index.js`, `commands/staff/index.js`,
`commands/team/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#supportreply <Ticket-ID> <Nachricht>` | Auf Support-Ticket antworten | Sendebestätigung; Nachricht wird dem Anfragenden privat zugestellt | Im konfigurierten Supportkanal eine offene Ticket-ID und Antwortnachricht angeben. |
| `#supportclose <Ticket-ID>` | Support-Ticket schließen | Schließbestätigung | Im konfigurierten Supportkanal die offene Ticket-ID angeben; der Anfragende wird benachrichtigt. |
| `#teamlist` | Teammitglieder anzeigen | Teamübersicht nach Rollen | Kein Argument. |
| `#modinfo [@Nutzer]` | Moderatorinformationen anzeigen | Textzeile mit Rolle | Zeigt standardmäßig die eigene Rolle; optional eine Person erwähnen. |
| `#kill @Bot` | Diesen Bot nur in der aktuellen Gruppe stummschalten | Bestätigung im Gruppenchat | Owner und Teammitglieder. Genau einen Bot per WhatsApp-Erwähnung markieren; andere Gruppen und private Chats bleiben aktiv. |
| `#unkill @Bot` | Diesen Bot in der aktuellen Gruppe wieder aktivieren | Bestätigung im Gruppenchat | Owner und Teammitglieder. Den Bot per WhatsApp-Erwähnung markieren. |
| `#teamhelp` | Teamhilfe anzeigen | Kurzreferenz der Team- und Moderationsbefehle | Kein Argument. |
