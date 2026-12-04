'use strict';

const fs = require('fs');
const path = require('path');

const SESSION_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const DEFAULT_BANNER = path.join('commands', 'assets', 'bot-banner.png');

function resolveProjectPath(projectRoot, value, name) {
  if (typeof value !== 'string' || !value.trim() || path.isAbsolute(value)) {
    throw new Error(`${name} muss ein relativer Pfad innerhalb des Projekts sein.`);
  }
  const resolved = path.resolve(projectRoot, value);
  const relative = path.relative(projectRoot, resolved);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`${name} muss innerhalb des Projektordners liegen.`);
  }
  return resolved;
}

function readDesign(projectRoot, designId) {
  if (typeof designId !== 'string' || !SESSION_ID_PATTERN.test(designId)) {
    throw new Error('designId muss eine Kleinbuchstaben-ID mit Ziffern und Bindestrichen sein.');
  }

  const designFile = path.join(projectRoot, 'sessions', 'designs', `${designId}.json`);
  const design = JSON.parse(fs.readFileSync(designFile, 'utf8'));
  if (!design.displayName || !design.season) {
    throw new Error(`Das Design "${designId}" benötigt displayName und season.`);
  }
  if (design.replyStyle !== undefined && (
    !Number.isInteger(design.replyStyle) || design.replyStyle < 0 || design.replyStyle > 4
  )) {
    throw new Error(`replyStyle im Design "${designId}" muss eine Zahl von 0 bis 4 sein.`);
  }

  const bannerPath = design.banner
    ? resolveProjectPath(projectRoot, design.banner, `banner im Design "${designId}"`)
    : path.join(projectRoot, DEFAULT_BANNER);
  const allowedBannerRoot = path.resolve(projectRoot, 'commands', 'assets') + path.sep;
  if (!bannerPath.startsWith(allowedBannerRoot)) {
    throw new Error(`banner im Design "${designId}" muss unter commands/assets liegen.`);
  }

  return {
    id: designId,
    displayName: design.displayName,
    season: design.season,
    tagline: design.tagline || '',
    replyStyle: design.replyStyle,
    bannerPath,
  };
}

function getEnvNumber(environment, key, label) {
  if (!key || !environment[key]) {
    throw new Error(`${label}: Die in der Session-Konfiguration angegebene Umgebungsvariable fehlt.`);
  }
  const number = String(environment[key]).replace(/\D/g, '');
  if (!/^\d{7,15}$/.test(number)) {
    throw new Error(`${label}: Die Telefonnummer in ${key} muss 7 bis 15 Ziffern haben.`);
  }
  return number;
}

function isWithin(parentPath, childPath) {
  const relative = path.relative(parentPath, childPath);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function loadSessionDefinitions(options = {}) {
  const projectRoot = path.resolve(options.projectRoot || path.join(__dirname, '..'));
  const filePath = path.resolve(options.filePath || path.join(projectRoot, 'sessions', 'instances.json'));
  const environment = options.environment || process.env;
  if (!fs.existsSync(filePath)) return null;

  const configuration = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(configuration.instances) || configuration.instances.length === 0) {
    throw new Error('sessions/instances.json muss mindestens eine Instanz in "instances" enthalten.');
  }

  const ids = new Set();
  const botNumbers = new Set();
  const authDirectories = [];
  const dataFiles = [];
  const instances = configuration.instances.map((item) => {
    if (!item || typeof item.id !== 'string' || !SESSION_ID_PATTERN.test(item.id) || ids.has(item.id)) {
      throw new Error('Jede Session benötigt eine eindeutige ID aus Kleinbuchstaben, Ziffern und Bindestrichen.');
    }
    ids.add(item.id);
    if (!item.name || !item.authDirectory || !item.dataFile) {
      throw new Error(`Session "${item.id}" benötigt name, authDirectory und dataFile.`);
    }

    const botNumber = getEnvNumber(environment, item.botNumberEnv, `Session "${item.id}"`);
    const ownerNumber = getEnvNumber(environment, item.ownerNumberEnv, `Session "${item.id}"`);
    if (botNumber === ownerNumber || botNumbers.has(botNumber)) {
      throw new Error(`Session "${item.id}" benötigt eine eindeutige Bot-Nummer, die von der Owner-Nummer abweicht.`);
    }
    botNumbers.add(botNumber);
    const extraOwners = item.ownerNumbersEnv && environment[item.ownerNumbersEnv]
      ? String(environment[item.ownerNumbersEnv]).split(',').map((number) => {
        const normalized = number.replace(/\D/g, '');
        if (!/^\d{7,15}$/.test(normalized)) {
          throw new Error(`Session "${item.id}" enthält eine ungültige zusätzliche Owner-Nummer.`);
        }
        return normalized;
      })
      : [];
    const ownerNumbers = [...new Set([ownerNumber, botNumber, ...extraOwners])];
    const authDirectory = resolveProjectPath(projectRoot, item.authDirectory, `authDirectory der Session "${item.id}"`);
    const dataFile = resolveProjectPath(projectRoot, item.dataFile, `dataFile der Session "${item.id}"`);
    const design = readDesign(projectRoot, item.designId);
    authDirectories.push(authDirectory);
    dataFiles.push(dataFile);

    return {
      id: item.id,
      name: item.name,
      botNumber,
      ownerNumber,
      ownerNumbers,
      authDirectory,
      dataFile,
      design,
    };
  });

  for (let left = 0; left < instances.length; left += 1) {
    for (let right = left + 1; right < instances.length; right += 1) {
      if (isWithin(authDirectories[left], authDirectories[right]) || isWithin(authDirectories[right], authDirectories[left])) {
        throw new Error('Jede Session muss einen eigenen, nicht überlappenden AUTH_DIRECTORY verwenden.');
      }
      if (isWithin(dataFiles[left], dataFiles[right]) || isWithin(dataFiles[right], dataFiles[left])) {
        throw new Error('Jede Session muss eine eigene, nicht überlappende DATA_FILE-Datei verwenden.');
      }
    }
  }
  for (const authDirectory of authDirectories) {
    for (const dataFile of dataFiles) {
      if (isWithin(authDirectory, dataFile) || isWithin(dataFile, authDirectory)) {
        throw new Error('AUTH_DIRECTORY und DATA_FILE müssen getrennte Pfadbereiche verwenden.');
      }
    }
  }

  return instances;
}

module.exports = { loadSessionDefinitions };
