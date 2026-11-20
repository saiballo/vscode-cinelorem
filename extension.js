/**
* @preserve
* Filename: extension.js
*
* Created: 21/04/2026 (17:17:13)
* Created by: Lorenzo Saibal Forti <lorenzo.forti@gmail.com>
*
* Last update: 14/10/2026 (19:45:36)
* Updated by: Lorenzo Saibal Forti <lorenzo.forti@gmail.com>
*
* Copyleft: 2026 - Tutti i diritti riservati
*
* Comments:
*/

"use strict";

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

const deactivate = () => {};

/**
 * Recupera e normalizza la configurazione dell'estensione Cinelorem.
 *
 * Converte i valori numerici e testuali nelle forme attese e applica i
 * valori predefiniti quando una preferenza non è configurata.
 *
 * @returns {{
 *     sentencesPerParagraph: number,
 *     defaultParagraphCount: number,
 *     allowDuplicatesInParagraph: boolean,
 *     datasetFile: string,
 *     datasetCustom: *,
 *     bundledDataset: string
 * }} Configurazione normalizzata dell'estensione.
 */
const getConfig = () => {

	const config = vscode.workspace.getConfiguration("cinelorem");

	return {
		"sentencesPerParagraph": Number(config.get("sentencesPerParagraph", 4)),
		"defaultParagraphCount": Number(config.get("defaultParagraphCount", 3)),
		"allowDuplicatesInParagraph": config.get("allowDuplicatesInParagraph", false) === true,
		"datasetFile": String(config.get("datasetFile", "")).trim(),
		"datasetCustom": config.get("datasetCustom", []),
		"bundledDataset": String(config.get("bundledDataset", "it")).trim()
	};
};

/**
 * Sostituisce ogni selezione dell'editor attivo con il testo fornito.
 *
 * Non esegue alcuna modifica se non è disponibile un editor attivo.
 *
 * @param {string} text Testo da inserire nelle selezioni correnti.
 */
const insertText = (text) => {

	const editor = vscode.window.activeTextEditor;

	if (typeof editor === "undefined" || editor === null) return;

	editor.edit((editBuilder) => {

		editor.selections.forEach((selection) => {
			editBuilder.delete(selection);
			editBuilder.insert(selection.start, text);
		});
	});
};

/**
 * Genera un intero casuale non negativo minore di un limite esclusivo.
 *
 * @param {number} max Limite superiore esclusivo.
 * @returns {number} Intero casuale compreso tra 0 e `max - 1`.
 */
const getRandomInt = (max) => {

	return Math.floor(Math.random() * max);
};

/**
 * Restituisce il percorso locale della prima cartella aperta nel workspace.
 *
 * @returns {string|null} Il percorso della cartella principale oppure `null` se non è disponibile.
 */
const getWorkspaceRootPath = () => {

	if (typeof vscode.workspace.workspaceFolders === "undefined" || vscode.workspace.workspaceFolders === null || vscode.workspace.workspaceFolders.length === 0) {

		return null;
	}

	return vscode.workspace.workspaceFolders[0].uri.fsPath;
};

/**
 * Normalizza un elenco mantenendo solo stringhe non vuote e prive di spazi superflui.
 *
 * @param {unknown} list Valore da normalizzare.
 * @returns {string[]} Elenco di stringhe normalizzate.
 */
const normalizeString = (list) => {

	if (!Array.isArray(list)) return [];

	return list.filter((item) => typeof item === "string").map((item) => item.trim()).filter((item) => item !== "");
};

/**
 * Legge e normalizza un file JSON contenente un array.
 *
 * Restituisce `null` se il file non è leggibile, il JSON non è valido o l'array risulta vuoto.
 *
 * @param {string} filePath Percorso del file JSON da leggere.
 * @returns {string[]|null} Array normalizzato oppure `null` in caso di errore o contenuto vuoto.
 */
const readJsonArrayFile = (filePath) => {

	try {

		const fileContent = fs.readFileSync(filePath, "utf8");
		const parsed = JSON.parse(fileContent);
		const normalized = normalizeString(parsed);

		if (normalized.length === 0) return null;

		return normalized;

	} catch (error) {

		console.error(error);
		return null;
	}
};

/**
 * Risolve il percorso del file delle frasi, privilegiando un file esistente
 * nel workspace e poi nella directory dell'estensione.
 *
 * @param {string|null|undefined} filePath Percorso configurato del file delle frasi.
 * @returns {string|null} Percorso assoluto risolto o `null` se non configurato.
 */
const resolvePhrasesFilePath = (filePath) => {

	if (typeof filePath === "undefined" || filePath === null || filePath === "") {

		return null;
	}

	if (path.isAbsolute(filePath)) return filePath;

	const workspaceRootPath = getWorkspaceRootPath();
	const extensionPath = __dirname;

	if (workspaceRootPath !== null) {

		const workspaceCandidate = path.join(workspaceRootPath, filePath);

		if (fs.existsSync(workspaceCandidate)) {

			return workspaceCandidate;
		}
	}

	const extensionCandidate = path.join(extensionPath, filePath);

	if (fs.existsSync(extensionCandidate)) return extensionCandidate;

	if (workspaceRootPath !== null) return path.join(workspaceRootPath, filePath);

	return extensionCandidate;
};

/**
 * Carica il dataset CineLorem incluso nell'estensione.
 *
 * Accetta esclusivamente il dataset inglese; qualsiasi altro valore seleziona
 * quello italiano. In caso di lettura non riuscita restituisce un messaggio
 * di errore compatibile con il formato previsto dai chiamanti.
 *
 * @param {string} bundledDataset Identificatore del dataset richiesto.
 * @returns {string[]} Elementi del dataset oppure un messaggio di errore.
 */
const loadBundledString = (bundledDataset) => {

	const safeBundledDataset = bundledDataset === "en" ? "en" : "it";
	const bundledFileName = safeBundledDataset === "en" ? "dataset_en.json" : "dataset_it.json";
	const bundledFilePath = path.join(__dirname, "data", bundledFileName);
	const bundledDatasetList = readJsonArrayFile(bundledFilePath);

	if (bundledDatasetList !== null) return bundledDatasetList;

	return ["cinelorem dataset error."];
};

/**
 * Carica un dataset JSON personalizzato dal percorso configurato.
 *
 * Restituisce `null` se il percorso non è risolvibile o se il file non esiste,
 * è vuoto o non contiene un array JSON valido; in questi casi mostra un avviso
 * e consente al chiamante di usare il dataset incluso nell'estensione.
 *
 * @param {string} filePath Percorso configurato del file contenente il dataset.
 * @returns {string[]|null} Array di stringhe caricato oppure `null` come fallback.
 */
const loadStringFromFile = (filePath) => {

	const resolvedPath = resolvePhrasesFilePath(filePath);

	if (resolvedPath === null) return null;

	if (fs.existsSync(resolvedPath) === false) {

		vscode.window.showWarningMessage("CineLorem: custom dataset file not found. Using bundled dataset.");
		return null;
	}

	const stringList = readJsonArrayFile(resolvedPath);

	if (stringList === null) {

		vscode.window.showWarningMessage("CineLorem: custom dataset file is empty or invalid. Using bundled dataset.");
		return null;
	}

	return stringList;
};

/**
 * Recupera il dataset testuale configurato, privilegiando quello personalizzato
 * e quello letto da file rispetto alla risorsa inclusa nell'estensione.
 *
 * @returns {string} Il dataset disponibile.
 */
const getString = () => {

	const config = getConfig();
	const customDataset = normalizeString(config["datasetCustom"]);

	if (customDataset.length > 0) return customDataset;

	if (config["datasetFile"] !== "") {

		const datasetFile = loadStringFromFile(config["datasetFile"]);

		if (datasetFile !== null && datasetFile.length > 0) {

			return datasetFile;
		}
	}

	return loadBundledString(config["bundledDataset"]);
};

/**
 * Restituisce casualmente una stringa dal dataset Cinelorem.
 *
 * Restituisce un messaggio di errore se il dataset non è un array popolato.
 *
 * @returns {string} Stringa casuale o messaggio di errore del dataset.
 */
const getRandomString = () => {

	const stringList = getString();

	if (!Array.isArray(stringList) || stringList.length === 0) {

		return "cinelorem dataset error.";
	}

	return stringList[getRandomInt(stringList.length)];
};

/**
 * Restituisce una copia dell'array con gli elementi ordinati casualmente.
 *
 * Non modifica l'array originale.
 *
 * @param {Array<unknown>} list Array da mescolare.
 * @returns {Array<unknown>} Nuovo array con gli elementi in ordine casuale.
 */
const shuffleArray = (list) => {

	const cloned = [...list];

	for (let i = cloned.length - 1; i > 0; i -= 1) {

		const j = Math.floor(Math.random() * (i + 1));

		[cloned[i], cloned[j]] = [cloned[j], cloned[i]];
	}

	return cloned;
};

/**
 * Genera le stringhe da includere in un paragrafo, rispettando la gestione dei duplicati.
 *
 * Restituisce un messaggio di errore se il dataset non è disponibile. Quando i duplicati
 * sono disabilitati, il numero di elementi non può superare le stringhe disponibili.
 *
 * @param {number} count Numero richiesto di stringhe.
 * @param {boolean} allowDuplicatesInParagraph Indica se una stringa può essere selezionata più volte.
 * @returns {string[]} Stringhe selezionate per il paragrafo.
 */
const getStringForParagraph = (count, allowDuplicatesInParagraph) => {

	const safeCount = Math.max(1, count);
	const stringList = getString();

	if (!Array.isArray(stringList) || stringList.length === 0) {

		return ["cinelorem dataset error."];
	}

	if (allowDuplicatesInParagraph) {

		const selected = [];

		for (let i = 0; i < safeCount; i += 1) {

			selected.push(stringList[getRandomInt(stringList.length)]);
		}

		return selected;
	}

	return shuffleArray(stringList).slice(0, Math.min(safeCount, stringList.length));
};

/**
 * Genera una stringa casuale da inserire nella riga corrente.
 *
 * @returns {string} Stringa casuale generata.
 */
const buildLine = () => {

	return getRandomString();
};

/**
 * Crea un paragrafo combinando le frasi selezionate in base alla configurazione corrente.
 *
 * @returns {string} Paragrafo generato con le frasi separate da spazi.
 */
const buildParagraph = () => {

	const config = getConfig();
	const selectedStringList = getStringForParagraph(config["sentencesPerParagraph"], config["allowDuplicatesInParagraph"]);

	return selectedStringList.join(" ");
};

/**
 * Genera più paragrafi separati da una riga vuota.
 *
 * Garantisce almeno un paragrafo anche quando il valore richiesto è inferiore a uno.
 *
 * @param {number} paragraphCount Numero di paragrafi da generare.
 * @returns {string} Paragrafi generati e separati da righe vuote.
 */
const buildMultipleParagraphs = (paragraphCount) => {

	const safeParagraphCount = Math.max(1, paragraphCount);
	const paragraphs = [];

	for (let i = 0; i < safeParagraphCount; i += 1) {

		paragraphs.push(buildParagraph());
	}

	return paragraphs.join("\n\n");
};

/**
 * Genera e inserisce nel documento la riga costruita dalla configurazione corrente.
 */
const generateLine = () => {

	insertText(buildLine());
};

/**
 * Genera e inserisce nel documento attivo un paragrafo creato automaticamente.
 */
const generateParagraph = () => {

	insertText(buildParagraph());
};

/**
 * Richiede il numero di paragrafi da inserire e aggiunge il testo generato nell'editor attivo.
 *
 * L'operazione viene annullata senza modifiche se l'utente chiude il campo di input.
 */
const generateMultipleParagraphs = async () => {

	const config = getConfig();

	const count = await vscode.window.showInputBox({
		"placeHolder": "How many paragraphs do you want to insert?",
		"value": String(config["defaultParagraphCount"]),
		"validateInput": (value) => {

			const parsedValue = Number.parseInt(value, 10);

			if (Number.isNaN(parsedValue) || parsedValue < 1) {

				return "Please enter a number greater than 0.";
			}

			return null;
		}
	});

	if (typeof count === "undefined") return;

	insertText(buildMultipleParagraphs(Number.parseInt(count, 10)));
};

/**
 * Registra i comandi dell'estensione e li associa al ciclo di vita del contesto VS Code.
 *
 * @param {vscode.ExtensionContext} context Contesto dell'estensione che gestisce le risorse da eliminare.
 */
const activate = (context) => {

	const commands = [
		vscode.commands.registerCommand("cinelorem.line", generateLine),
		vscode.commands.registerCommand("cinelorem.paragraph", generateParagraph),
		vscode.commands.registerCommand("cinelorem.multipleParagraphs", generateMultipleParagraphs)
	];

	commands.forEach((command) => {
		context.subscriptions.push(command);
	});
};

module.exports = {
	activate,
	deactivate
};
