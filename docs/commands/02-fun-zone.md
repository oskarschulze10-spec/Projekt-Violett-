# FUN ZONE — Menü 2

**Aufruf:** `#menu2`

**Design:** nummerierte Textliste mit Fun-Zone-Symbol. Interaktionen erscheinen
als animierte GIF-/Videoantwort mit Erwähnung und kurzem Caption-Text; einfache
Spiele antworten als Text. Bei Interaktionen kann das Ziel per Erwähnung oder
Antwort auf eine Nachricht gewählt werden; optionale Zielangaben beziehen sich
auf den eigenen Account, wenn kein Ziel angegeben wird.
**Quelle:** `commands/index.js`, `commands/fun/index.js`.

| Befehlscode | Name | Oberfläche/Design | Beschreibung und genaue Nutzung |
| --- | --- | --- | --- |
| `#aura [@user]` | Aura-Level anzeigen | Animierte GIF-Antwort mit Wert von 1–100 | Zeigt einen zufälligen Aura-Wert für die erwähnte Person oder den Absender. |
| `#howgay [@user]` | Spielerischen Prozentwert anzeigen | Animierte GIF-Antwort mit Prozentwert | Spielerischer Zufallswert von 0–100 für die erwähnte Person oder den Absender. |
| `#slap [@user]` | Nutzer spielerisch ohrfeigen | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#pat [@user]` | Nutzer den Kopf tätscheln | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#highfive [@user]` | High-Five geben | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#blush [@user]` | Verlegen werden | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#wink [@user]` | Mysteriös zuzwinkern | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#comfort [@user]` | Nutzer trösten | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#wave [@user]` | Nutzer zuwinken | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#bonk [@user]` | Nutzer spielerisch bonken | Animierte GIF-Antwort mit Erwähnungen | Optional Ziel erwähnen oder auf dessen Nachricht antworten; ohne Ziel verwendet der Handler den Absender. |
| `#joke` | Einen Witz erzählen | Kurze Textantwort mit Emoji | Gibt einen zufällig ausgewählten Witz aus. |
| `#8ball <Frage>` | Magische 8-Ball-Antwort | Textantwort mit 🎱 | Benötigt eine Frage; antwortet zufällig aus den eingebauten Antwortmöglichkeiten. |
| `#rate <Text>` | Etwas spielerisch bewerten | Textantwort mit Stern und Wertung | Benötigt einen Text; gibt dafür einen zufälligen Wert von 1–100 aus. |
