# COMMUNITY — Menü 5

**Aufruf:** `#menu5`

**Zugriff:** Alle Nutzer.
**Design:** nummerierte Community-Textliste; Status- und Vorschlagsbefehle
antworten mit Textübersichten, Einreichungen erzeugen Bestätigungen oder
Support-Tickets.
**Quelle:** `commands/index.js`, `commands/staff/index.js`,
`commands/team/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#community` | Community-Statistiken und Allianzpartner anzeigen | Gerahmte Community-Übersicht | Zeigt registrierte Nutzer, verbundene Gruppen, Laufzeit und Allianzpartner. Kein Argument. |
| `#staffrank` | Violette-Teamrang anzeigen | Rangüberschrift mit eigener Rolle | Zeigt den Rang des Absenders. Kein Argument. |
| `#alliance list` | Allianzpartner verwalten | Liste mit Namen und Einladungslink/ID | `list` zeigt Partner; `add [Name]` fügt die aktuelle Gruppe hinzu, `remove` entfernt sie. Hinzufügen/Entfernen nur für Co-Owner und Owner, aus der Partnergruppe heraus. |
| `#join <WhatsApp-Gruppenlink>` | Violette-Beitritt anfordern | Textbestätigung und formatierte Join-Anfrage im Teamkanal | In einer privaten Nachricht den Gruppenlink `https://chat.whatsapp.com/<Code>` angeben. |
| `#support <Nachricht>` | Support-Ticket senden | Bestätigung und formatierte Ticket-Nachricht im Supportkanal | In einer privaten Nachricht das Problem beschreiben. |
| `#suggest <Idee>` | Befehlsvorschlag einreichen | Bestätigung mit Vorschlags-ID | Idee als Text übergeben; Owner können den Vorschlag anschließend entscheiden. |
| `#suggestions` | Offene Befehlsvorschläge anzeigen | Textliste mit IDs, Inhalt und Einreichern | Kein Argument. Alias: `#ideas`. |
