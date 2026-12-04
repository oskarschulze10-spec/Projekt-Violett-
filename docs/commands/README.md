# Befehlsreferenz

Diese Referenz dokumentiert die Menüeinträge und registrierten Befehle aus
`commands/`. Sie ist aus dem Quellcode abgeleitet; maßgeblich bleiben die
Handler und `MENU_CATEGORIES` in `commands/index.js` sowie die jeweiligen
Kategorie-Dateien.

Der Standardpräfix ist `#`. Wenn er mit `#prefix set <Zeichen>` geändert wurde,
ersetze `#` in den Beispielen durch den konfigurierten Präfix. Platzhalter in
spitzen Klammern sind einzusetzende Werte; eckige Klammern kennzeichnen optionale
Angaben. `@Nutzer` meint eine WhatsApp-Erwähnung, sofern nicht ausdrücklich eine
Antwort auf eine Nachricht unterstützt wird.

## Hauptmenüs

| Menü | Eintrag | Zugriff | Dokumentation |
| --- | --- | --- | --- |
| 1 | ACCOUNT | Alle | [Account](01-account.md) |
| 2 | FUN ZONE | Alle | [Fun Zone](02-fun-zone.md) |
| 3 | ECONOMY | Alle | [Economy](03-economy.md) |
| 4 | GROUP MODERATION | Moderationsteam und Owner | [Gruppenmoderation](04-group-moderation.md) |
| 5 | COMMUNITY | Alle | [Community](05-community.md) |
| 6 | SUPPORTER MENU | Support-Team und höhere Rollen | [Supporter](06-supporter.md) |
| 7 | MODERATOR MENU | Moderationsteam und Owner | [Moderationsteam](07-moderator.md) |
| 8 | CO-OWNER MENU | Co-Owner und Owner | [Co-Owner](08-co-owner.md) |
| 9 | OWNER MENU | Owner | [Owner](09-owner.md) |

`#menu` öffnet die Hauptübersicht. `#menu1` bis `#menu9` öffnen die jeweiligen
Kategorien. Der Bot sendet die Menüeinträge als Text; für die Hauptübersicht
kann zusätzlich das Bannerbild sowie eine interaktive WhatsApp-Auswahl erscheinen.
Die Verfügbarkeit der interaktiven WhatsApp-Oberfläche hängt vom Client ab.
Antworttexte, die über `ctx.reply` gesendet werden, können — soweit nicht durch
den Handler geschützt — mit `#setdesign` angepasst sein.

## Befehle außerhalb der Menüs

Die registrierten Befehle, die nicht als Eintrag in `MENU_CATEGORIES` aufgeführt
sind, stehen in [Weitere Befehle](other-commands.md). Einige Kategorie-Menüs
enthalten Einträge, deren Handler in anderen Moduldateien liegen; die
Dokumentation nennt jeweils den tatsächlich registrierten Befehl.

## Pflege

Bei Änderungen an Befehlen zuerst die Registrierung und Handler im Quellcode
prüfen. Menüzugehörigkeit und angezeigte Schreibweise stammen aus
`MENU_CATEGORIES` in `commands/index.js`; Beschreibung, Aliase und
Ausgabeverhalten stammen aus den jeweiligen `commands/*/index.js`-Dateien.
Änderungen an diesem Verzeichnis sollten im selben Patch wie die
Befehlsänderung aktualisiert werden.
