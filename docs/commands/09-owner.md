# OWNER MENU — Menü 9

**Aufruf:** `#menu9`

**Zugriff:** Owner.
**Design:** nummerierte Owner-Kontrollliste. Verwaltungsaktionen liefern
Textbestätigungen, Statuslisten oder zusammengefasste Ergebnisse.
**Quelle:** `commands/index.js`, `commands/owner/index.js`,
`commands/staff/index.js`, `commands/general/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#addcoowner @user` | Co-Owner ernennen | Rangbestätigung | Erwähne die Person, die Co-Owner werden soll. |
| `#delcoowner @user` | Co-Owner-Rang entfernen | Rangbestätigung | Erwähne die Person. |
| `#addmod @user` | Moderator ernennen | Rangbestätigung | Erwähne die Person. |
| `#delmod @user` | Moderator entfernen | Rangbestätigung | Erwähne die Person. |
| `#addbotdesigner @user` | Bot_Designer ernennen | Rangbestätigung | Erwähne die Person; die Rolle hat Moderatorrechte. |
| `#delbotdesigner @user` | Bot_Designer-Rang entfernen | Rangbestätigung | Erwähne die Person. |
| `#addsupport @user` | Support ernennen | Rangbestätigung | Erwähne die Person. |
| `#delsupport @user` | Support entfernen | Rangbestätigung | Erwähne die Person. |
| `#removeaccount confirm @user` | Nutzerkonto dauerhaft entfernen | Warnhinweis und Bestätigung | Erfordert das Wort `confirm` und eine Erwähnung oder internationale Telefonnummer. Löscht die gespeicherten Kontodaten; Owner-Konten sind geschützt. |
| `#setjoingroup [Gruppen-ID]` | Gruppe für Join-Anfragen festlegen | Textbestätigung | In der Zielgruppe ausführen oder deren ID angeben. |
| `#setsupportgroup [Gruppen-ID]` | Gruppe für Support-Tickets festlegen | Textbestätigung | In der Zielgruppe ausführen oder deren ID angeben. |
| `#alliance list` | Allianzpartner verwalten | Partnerliste oder Bestätigung | `list` zeigt Partner; `add [Name]` oder `remove` wird in der betreffenden Partnergruppe ausgeführt. |
| `#botstats` | Bot-Statistiken anzeigen | Zahlenübersicht | Zeigt gespeicherte Nutzer, verbundene Gruppen und registrierte Befehle. |
| `#prefix set <Zeichen>` | Befehlspräfix ändern | Textbestätigung und neue Hauptmenüansicht | Präfix muss 1–3 Zeichen lang sein, ohne Leerzeichen und ohne Buchstaben/Ziffern. |
| `#setdesign <Befehl> <Text>` | Antwortdesign eines Befehls festlegen | Bestätigung | Ersetzt die Standardantwort des Befehls durch `<Text>` (max. 4096 Zeichen). Datenschutz- und Registrierungsbefehle sind geschützt. Alias: `#design`. |
| `#resetdesign <Befehl>` | Eigenes Befehlsdesign zurücksetzen | Bestätigung | Stellt die Standardantwort des angegebenen Befehls wieder her. |
| `#maintenance [on\|off\|status]` | Wartungsmodus verwalten | Aktiv/Aus-Statuszeile | Ohne Argument wird der Status angezeigt. `on` aktiviert, `off` deaktiviert. Alias: `#maint`. |
| `#reload` | Botdaten neu laden | Textantwort | Der Handler weist darauf hin, dass Daten mit jedem Befehl gespeichert werden und kein Prozessneustart erforderlich ist. |
