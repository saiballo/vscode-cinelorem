/**
* @preserve
* Filename: extension.js
*
* Created: 21/04/2026 (17:17:13)
* Created by: Lorenzo Saibal Forti <lorenzo.forti@gmail.com>
*
* Last update: 27/04/2026 (15:43:30)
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

const getRandomInt = (max) => {

	return Math.floor(Math.random() * max);
};

const getWorkspaceRootPath = () => {

	if (typeof vscode.workspace.workspaceFolders === "undefined" || vscode.workspace.workspaceFolders === null || vscode.workspace.workspaceFolders.length === 0) {

		return null;
	}

	return vscode.workspace.workspaceFolders[0].uri.fsPath;
};

const normalizeString = (list) => {

	if (!Array.isArray(list)) return [];

	return list.filter((item) => typeof item === "string").map((item) => item.trim()).filter((item) => item !== "");
};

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

const loadBundledString = (bundledDataset) => {

	const safeBundledDataset = bundledDataset === "en" ? "en" : "it";
	const bundledFileName = safeBundledDataset === "en" ? "dataset_en.json" : "dataset_it.json";
	const bundledFilePath = path.join(__dirname, "data", bundledFileName);
	const bundledDatasetList = readJsonArrayFile(bundledFilePath);

	if (bundledDatasetList !== null) return bundledDatasetList;

	return ["cinelorem dataset error."];
};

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

const getRandomString = () => {

	const stringList = getString();

	if (!Array.isArray(stringList) || stringList.length === 0) {

		return "cinelorem dataset error.";
	}

	return stringList[getRandomInt(stringList.length)];
};

const shuffleArray = (list) => {

	const cloned = [...list];

	for (let i = cloned.length - 1; i > 0; i -= 1) {

		const j = Math.floor(Math.random() * (i + 1));

		[cloned[i], cloned[j]] = [cloned[j], cloned[i]];
	}

	return cloned;
};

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

const buildLine = () => {

	return getRandomString();
};

const buildParagraph = () => {

	const config = getConfig();
	const selectedStringList = getStringForParagraph(config["sentencesPerParagraph"], config["allowDuplicatesInParagraph"]);

	return selectedStringList.join(" ");
};

const buildMultipleParagraphs = (paragraphCount) => {

	const safeParagraphCount = Math.max(1, paragraphCount);
	const paragraphs = [];

	for (let i = 0; i < safeParagraphCount; i += 1) {

		paragraphs.push(buildParagraph());
	}

	return paragraphs.join("\n\n");
};

const generateLine = () => {

	insertText(buildLine());
};

const generateParagraph = () => {

	insertText(buildParagraph());
};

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
