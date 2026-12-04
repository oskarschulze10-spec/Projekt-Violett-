# Weitere Befehle

Diese Befehle sind im aktuellen Quellcode registriert, aber nicht als
Befehlseintrag in `MENU_CATEGORIES` aufgeführt. Die Namen/Beschreibungen und
Aliase stammen aus der effektiven Command-Registry; die Nutzungsformen wurden
an den Handlern und deren Validierung ausgerichtet.

| Befehlscode | Name | Aliase | Genaue Nutzung |
| --- | --- | --- | --- |
| `#update [check\|info]` | GitHub-Entwicklungsstand prüfen und installieren (nur Owner) | — | Ohne Argument installieren; `check` prüft auf Updates, `info` zeigt Branch und Versionsinformationen. |
| `#tease [@user]` | Spicy: neckt | — | Optional eine Person erwähnen oder auf deren Nachricht antworten; ohne Ziel wird der Absender verwendet. Spicy-Zugriff muss erlaubt sein. |
| `#fantasy [@user]` | Spicy: teilt eine nicht-grafische Fantasie mit | — | Optional eine Person erwähnen oder auf deren Nachricht antworten; ohne Ziel wird der Absender verwendet. Spicy-Zugriff muss erlaubt sein. |
| `#spicyrate <Text>` | Spicy-Inhalt bewerten | — | Erforderlich ist ein Text; gibt einen zufälligen Spicy-Wert aus. |
| `#ping` | Verbindung und Antwortzeit prüfen | — | Kein Argument; antwortet mit Pong und gemessener Antwortzeit. |
| `#help [Befehl]` | Menü öffnen oder Befehlsinfo anzeigen | `#menu` | Ohne Argument öffnet es das Hauptmenü. Mit Befehlsname zeigt es Beschreibung, Aliase und Nutzung. |
| `#commands` | Alle registrierten Befehle anzeigen | — | Kein Argument; zeigt die effektiven registrierten Befehle mit Beschreibung. |
| `#creategroup <Name> [\| <Name> ...]` | Neue WhatsApp-Gruppe erstellen (nur Owner) | `#mkgroup` | Ein Name erstellt eine Gruppe. Mehrere durch `\|` getrennte Namen funktionieren in einer Community als Untergruppen. |
| `#hub <Community> \| <Gruppe 1> [\| <Gruppe 2> ...]` | Neue Community mit Untergruppen erstellen (nur Owner) | — | Community-Namen und danach optionale Gruppennamen mit `\|` trennen. |
| `#communitylink <Community-ID>` | Aktuelle Gruppe einer Community hinzufügen | `#clink` | Als Owner in der Zielgruppe ausführen und Community-ID angeben. |
| `#bomba` | Alle Community-Gruppen leeren (nur Owner) | — | In einer Community oder verknüpften Untergruppe ausführen. Entfernt die Mitglieder der verknüpften Gruppen außer geschütztem Owner/Bot; Bot muss dort Admin sein. |
| `#ca @user` | Zielmitglied in passenden Community-Untergruppen zum Admin machen | — | Als Owner in einer Community oder Untergruppe ausführen; Ziel erwähnen oder auf dessen Nachricht antworten. |
| `#clone <Name>` | Aktuelle Gruppe mit denselben Mitgliedern kopieren (nur Owner) | — | Als Owner in der Gruppe ausführen und den Namen der neuen Gruppe angeben. Der registrierte Beschreibungstext nennt zusätzlich Admins; der Handler verlangt Owner-Rechte. |
| `#promoteall` | Alle Gruppenmitglieder zu Admins machen (nur Owner) | — | In der aktuellen Gruppe ausführen; Bot muss WhatsApp-Gruppenadmin sein. |
| `#nuke` | Gruppe umbenennen und leeren | — | In der Gruppe als Owner und WhatsApp-Gruppenadmin ausführen. Benennt die Gruppe um und entfernt andere Mitglieder außer Owner/Bot. |
| `#ignorebot add\|remove\|list` | Einen Bot per Antwort filtern | — | `list` zeigt die Filterliste; für `add` oder `remove` den Bot erwähnen oder direkt auf seine Nachricht antworten. |
| `#groupignore on\|off\|status` | Bot in einer Gruppe aus- oder einschalten (nur Owner) | `#gi` | Nur in einer Gruppe. `on` schaltet den Bot dort aus, `off` wieder ein; ohne Argument oder mit `status` wird der Status angezeigt. |
| `#kill @Bot` | Diesen Bot in der aktuellen Gruppe stummschalten | — | Nur Owner und Team. Genau einen Bot per WhatsApp-Erwähnung markieren; wirkt nur für diese Bot-Instanz und diese Gruppe. |
| `#unkill @Bot` | Diesen Bot in der aktuellen Gruppe wieder aktivieren | — | Nur Owner und Team. Den Bot per WhatsApp-Erwähnung markieren; hebt nur die gruppenbezogene Stummschaltung dieser Instanz auf. |
| `#say <Text>` | Text wiederholen | — | Gibt den angegebenen Text zurück. |
| `#welcome @user <Name>` | Account für einen Nutzer direkt einrichten (nur Owner) | — | Ziel erwähnen und Anzeigenamen angeben. |
| `#vip set <Tage> [@Nutzer]` | VIP für sich oder einen Nutzer vergeben (nur Mods) | — | 1–365 Tage. Ziel erwähnen, auf dessen Nachricht antworten oder Ziel weglassen, um sich selbst VIP zu geben. |
| `#adult yes\|no\|status` | 18+-Bestätigung verwalten | — | `yes` nur als volljährige Person bestätigen; `no` widerrufen; `status` zeigt den aktuellen Status. |
| `#spicy on\|off\|status` | Spicy-Modus verwalten | — | In Gruppen dürfen Owner/Moderatoren den Modus schalten. In privaten Chats ist er an die persönliche `#adult`-Bestätigung gebunden. Ohne Argument wird der Status angezeigt. |
| `#tempban @user <Minuten>` | Nutzer zeitweise sperren (nur Owner) | — | Ziel erwähnen; Dauer bis maximal 365 Tage. |
| `#ban @user` | Nutzer dauerhaft sperren (nur Owner) | — | Ziel erwähnen oder internationale Nummer angeben. |
| `#unban @user` | Nutzer-Bann aufheben (nur Owner) | — | Ziel erwähnen oder internationale Nummer angeben. |
| `#block <Nummer>` | Private Nachrichten/Befehle blockieren (nur Owner) | — | Internationale Telefonnummer oder erwähnte Person angeben; Owner-Konten sind geschützt. |
| `#unblock <Nummer>` | Privatchat entsperren (nur Owner) | — | Internationale Telefonnummer oder erwähnte Person angeben. |
| `#pb <Ländervorwahl + Nummer>` | WhatsApp-Profilbild und öffentliche Profildaten einer Nummer anzeigen | — | Telefonnummer mit Ländervorwahl angeben (7–15 Ziffern); zeigt nur öffentlich verfügbare Profildaten. |
| `#secretlover @user` | Secret Lover markieren | — | Andere Person erwähnen. |
| `#secretmommy @user` | Secret Mommy markieren | — | Andere Person erwähnen. |
| `#secretdaddy @user` | Secret Daddy markieren | — | Andere Person erwähnen. |
| `#balance` | SES-Guthaben anzeigen | `#bitcoin`, `#coins` | Kein Argument; zeigt das Guthaben als SES (SeelenSplitter). |
| `#hourly` | Alle 60 Minuten SES abholen | — | Kein Argument; verwendet den Stunden-Cooldown. |
| `#seb [@user]` | Harmlosen Roast über die fiktive Bot-Rivalenfigur Seb | — | Optional eine Person erwähnen oder auf eine Nachricht antworten; andernfalls bezieht sich der Roast auf Seb. |
| `#hug [@user]` | Nutzer umarmen | — | Optional Ziel erwähnen oder auf Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#kiss [@user]` | Nutzer küssen | — | Optional Ziel erwähnen oder auf Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#cuddle [@user]` | Nutzer kuscheln | — | Optional Ziel erwähnen oder auf Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#fuck [@user]` | Frecher Spaßbefehl | — | Optional Ziel erwähnen oder auf Nachricht antworten; Spicy-Zugriff muss erlaubt sein. |
| `#ship @Nutzer1 @Nutzer2` | Zwei Nutzer shippen | — | Zwei unterschiedliche Personen erwähnen; antwortet mit Ship-Level und Animation. |
| `#flirt [@user]` | Nutzer verspielt anflirten | — | Optional Ziel erwähnen oder auf Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#seduce [@user]` | Nicht-grafisch verführen | — | Optional Ziel erwähnen oder auf Nachricht antworten; Spicy-Zugriff muss erlaubt sein. |
| `#makeout [@user]` | Intensiven Kuss andeuten | — | Optional Ziel erwähnen oder auf Nachricht antworten; Spicy-Zugriff muss erlaubt sein. |
| `#private [@user]` | Privaten Moment andeuten | — | Optional Ziel erwähnen oder auf Nachricht antworten; Spicy-Zugriff muss erlaubt sein. |
| `#give @user <Betrag>` | SES vergeben (nur Owner) | — | Ziel erwähnen und Betrag angeben. |
| `#coinflip <Betrag>` | SES bei Kopf/Zahl setzen | `#cf` | Betrag angeben; Ergebnis und Kontostand werden als Text ausgegeben. |
| `#slots <Betrag>` | Slotmaschine spielen | — | Einsatzbetrag angeben. |
| `#dice <Betrag>` | Würfel-Casino spielen | — | Einsatzbetrag angeben. |
| `#roulette <rot\|schwarz\|grün> <Betrag>` | Roulette spielen | — | Farbe und Einsatzbetrag angeben; `gruen` wird ebenfalls akzeptiert. |
| `#highlow <höher\|niedriger> <Betrag>` | High-Low-Casino spielen | — | Wahl und Einsatzbetrag angeben; `hoeher` wird ebenfalls akzeptiert. |
| `#blackjack <Betrag>` | Blackjack spielen | — | Einsatzbetrag angeben. |
| `#crash <Betrag>` | Crash-Multiplikator spielen | — | Einsatzbetrag angeben. Multiplikator liegt zwischen 1,00x und 4,99x; ab 3,00x gewinnst du (50% der möglichen Werte). |
| `#baccarat <Betrag>` | Baccarat spielen | — | Einsatzbetrag angeben. |
| `#lottery <Betrag>` | Lotterie spielen | — | Einsatzbetrag angeben. |
| `#invite <internationale Nummer>` | Nutzer direkt hinzufügen oder per Gruppenlink einladen (Owner/Mods) | — | In einer Gruppe eine Telefonnummer mit Ländervorwahl angeben. Wenn direktes Hinzufügen fehlschlägt, wird ein Gruppenlink gesendet. |
| `#inviteall <Nummer1> <Nummer2> ...` | Mehrere ausdrücklich angegebene Nummern einladen (Owner/Mods) | — | In einer Gruppe eine oder mehrere Telefonnummern (je 7–15 Ziffern) angeben. Gruppenlinks werden nicht in Mitgliederlisten umgewandelt. |
| `#addgo @user` | GruppenOpfer (GO) mit Moderatorrechten ernennen (nur Owner) | — | Ziel erwähnen. |
| `#delgo @user` | GruppenOpfer (GO) entfernen (nur Owner) | — | Ziel erwähnen. |
| `#selfpromote` | Absender zum Gruppenadmin machen (Mods) | — | Kein Argument; Bot muss Admin sein. |
| `#selfdemote` | Absender zum normalen Mitglied machen (Mods) | — | Kein Argument; Bot muss Admin sein. |
| `#bcgroup list\|add\|remove [Gruppen-ID]` | Broadcast-Gruppen verwalten (nur Owner) | `#bcgroups` | `list` zeigt Auswahl; `add`/`remove` nutzt die aktuelle Gruppe oder eine Gruppen-ID. |
| `#bc <Nachricht>` | Broadcast an ausgewählte Gruppen (Owner/Mods) | — | Sendet die Nachricht an ausgewählte Gruppen; wenn keine Auswahl gespeichert ist, an Gruppen, in denen der Bot Admin ist. |
| `#suggestion <ID> yes\|no` | Befehlsvorschlag annehmen oder ablehnen (nur Owner) | `#decide` | Entscheidung für einen offenen Vorschlag mit ID angeben. |
| `#mt add <Befehl>` | Befehle in Wartung setzen und verwalten (nur Owner) | — | `add` oder `remove` plus Befehl; `#mt list` zeigt alle Befehle in Wartung. |
| `#alias add <Kurzname> <Befehl>` | Eigene Kurzbefehle verwalten (nur Owner) | — | `add` speichert einen Alias für einen registrierten Befehl; `remove <Kurzname>` löscht ihn; `list` zeigt eigene Aliase. Ohne Argument wird `list` verwendet. |
| `#coownermenu` | Co-Owner-Menü öffnen | — | Kein Argument; öffnet das Co-Owner-Werkzeugmenü für berechtigte Rollen. |
| `#ownermenu` | Owner-Menü öffnen | — | Kein Argument; öffnet das Owner-Kontrollmenü. |

Die neun Hauptmenüöffner `#menu1` bis `#menu9` sind im
[Befehlsindex](README.md) dokumentiert und hier nicht erneut aufgeführt.
