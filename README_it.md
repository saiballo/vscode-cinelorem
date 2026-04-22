# CineLorem

> CineLorem è una semplice estensione per VS Code che inserisce citazioni casuali ispirate a celebri frasi cinematografiche, come alternativa al Lorem Ipsum.

![](https://img.shields.io/badge/Made%20with%20love%20and-node-blue)
[![MIT license](https://img.shields.io/badge/License-MIT-green.svg)](https://lbesson.mit-license.org/)

## Funzionalità

- Inserire una singola riga di testo ispirata al cinema
- Inserire un paragrafo composto da più citazioni
- Generare più paragrafi per contenuti di esempio
- Possibilità di usare un dataset di frasi custom

## Utilizzo

Apri la Command Palette:

```
F1 oppure Ctrl+Shift+P (Cmd+Shift+P su macOS)
```

Digita **CineLorem** e scegli uno dei comandi disponibili:

- **CineLorem: Insert line**
- **CineLorem: Insert paragraph**
- **CineLorem: Insert multiple paragraphs**

## Comandi

L’estensione fornisce i seguenti comandi:

- `cinelorem.line`
- `cinelorem.paragraph`
- `cinelorem.multipleParagraphs`

## Personalizzazione

CineLorem include alcune impostazioni per controllare la generazione del testo:

- **Numero di frasi per paragrafo**
- **Numero predefinito di paragrafi**
- **Permettere frasi duplicate all’interno di un paragrafo**

Puoi configurarle in:

```
File > Preferences > Settings > cerca "CineLorem"
```

### Dataset personalizzato

Puoi sovrascrivere il dataset predefinito e usare le tue frasi.

Ci sono due modi per farlo:

#### 1. Dataset inline

Definisci le frasi direttamente nelle impostazioni:

```json
"cinelorem.datasetCustom": [
	"Winter is coming.",
	"Say hello to my little friend.",
	"I'll be back."
]
```

#### 2. File JSON esterno

Specifica il percorso di un file JSON contenente un array di stringhe:

```json
"cinelorem.datasetFile": "data/custom.json"
```

Esempio di my-quotes.json:

```json
[
	"May the Force be with you.",
	"Here's looking at you, kid.",
	"You talking to me?"
]
```

Note:

* Il percorso può essere relativo al workspace o assoluto
* Se il file non viene trovato o non è valido, CineLorem utilizzerà il dataset interno
* Se sono impostati sia `datasetCustom` che `datasetFile`, ha priorità `datasetCustom`

## Scorciatoie da tastiera

Non sono definite scorciatoie di default per evitare conflitti.

Puoi assegnarle in:

```
Preferences > Keyboard Shortcuts
```

oppure direttamente in `keybindings.json`:

```json
{
	"key": "ctrl+shift+l",
	"command": "cinelorem.paragraph",
	"when": "editorTextFocus"
}
```

## Compatibilità

Questa estensione funziona solo su VS Code Desktop.
Non è supportata su VS Code Web (vscode.dev / github.dev).

## Perché CineLorem?

Il Lorem Ipsum è utile, ma privo di significato.
CineLorem aggiunge personalità ai tuoi contenuti di esempio usando frasi riconoscibili in stile cinematografico.

## DevTeam

### ARMADA 429
<img src="https://raw.githubusercontent.com/saiballo/saiballo/refs/heads/master/armada429.png" width="80" height="80">
<br><br>

**Lorenzo "Saibal" Forti** - <lorenzo.forti@gmail.com>

## Licenza

[![MIT license](https://img.shields.io/badge/License-MIT-green.svg)](https://lbesson.mit-license.org/)
![](https://img.shields.io/badge/License-Copyleft%20Saibal%20--%20All%20Rights%20Reserved-red)
