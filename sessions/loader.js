'use strict';

const fs = require('fs');
const path = require('path');

const SESSION_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const DEFAULT_BANNER = path.join('commands', 'assets', 'bot-banner.png');

function readJson(filePath, description) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`${description} enthält kein gültiges JSON.`);
    }
    throw error;
  }
}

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
  const design = readJson(designFile, `Design "${designId}"`);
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

function addValidationError(instance, message) {
  instance.error = instance.error ? `${instance.error}; ${message}` : message;
}

function loadSessionDefinitions(options = {}) {
  const projectRoot = path.resolve(options.projectRoot || path.join(__dirname, '..'));
  const filePath = path.resolve(options.filePath || path.join(projectRoot, 'sessions', 'instances.json'));
  const environment = options.environment || process.env;
  if (!fs.existsSync(filePath)) return null;

  const configuration = readJson(filePath, 'sessions/instances.json');
  if (!Array.isArray(configuration.instances) || configuration.instances.length === 0) {
    throw new Error('sessions/instances.json muss mindestens eine Instanz in "instances" enthalten.');
  }

  const ids = new Map();
  const instances = configuration.instances.map((item, index) => {
    const fallbackId = `session-${String(index + 1).padStart(3, '0')}`;
    const instance = {
      id: typeof item?.id === 'string' && SESSION_ID_PATTERN.test(item.id) ? item.id : fallbackId,
      name: typeof item?.name === 'string' && item.name.trim() ? item.name : `Session ${index + 1}`,
      botNumber: '',
      error: '',
    };

    try {
      if (!item || typeof item.id !== 'string' || !SESSION_ID_PATTERN.test(item.id)) {
        throw new Error('ID muss Kleinbuchstaben, Ziffern und Bindestriche enthalten.');
      }
      if (ids.has(item.id)) {
        addValidationError(ids.get(item.id), 'Session-ID ist nicht eindeutig.');
        throw new Error('Session-ID ist nicht eindeutig.');
      }
      ids.set(item.id, instance);
      instance.design = readDesign(projectRoot, item.designId);
      if (!item.name || !item.authDirectory || !item.dataFile) {
        throw new Error('name, authDirectory und dataFile werden benötigt.');
      }

      instance.authDirectory = resolveProjectPath(projectRoot, item.authDirectory, `authDirectory der Session "${instance.id}"`);
      instance.dataFile = resolveProjectPath(projectRoot, item.dataFile, `dataFile der Session "${instance.id}"`);
      const botNumber = getEnvNumber(environment, item.botNumberEnv, `Session "${instance.id}"`);
      instance.botNumber = botNumber;
      const ownerNumber = getEnvNumber(environment, item.ownerNumberEnv, `Session "${instance.id}"`);
      if (botNumber === ownerNumber) {
        throw new Error('BOT_NUMBER muss sich von OWNER_NUMBER unterscheiden.');
      }
      const extraOwners = item.ownerNumbersEnv && environment[item.ownerNumbersEnv]
        ? String(environment[item.ownerNumbersEnv]).split(',').map((number) => {
          const normalized = number.replace(/\D/g, '');
          if (!/^\d{7,15}$/.test(normalized)) {
            throw new Error(`Session "${instance.id}" enthält eine ungültige zusätzliche Owner-Nummer.`);
          }
          return normalized;
        })
        : [];
      const ownerNumbers = [...new Set([ownerNumber, botNumber, ...extraOwners])];
      instance.ownerNumber = ownerNumber;
      instance.ownerNumbers = ownerNumbers;
    } catch (error) {
      addValidationError(instance, error.message);
    }

    return instance;
  });

  const configuredInstances = instances.filter((instance) => !instance.error);
  for (let left = 0; left < instances.length; left += 1) {
    for (let right = left + 1; right < instances.length; right += 1) {
      const first = instances[left];
      const second = instances[right];
      if (first.authDirectory && second.authDirectory
        && (isWithin(first.authDirectory, second.authDirectory) || isWithin(second.authDirectory, first.authDirectory))) {
        addValidationError(first, 'AUTH_DIRECTORY überschneidet sich mit einer anderen Session.');
        addValidationError(second, 'AUTH_DIRECTORY überschneidet sich mit einer anderen Session.');
      }
      if (first.dataFile && second.dataFile
        && (isWithin(first.dataFile, second.dataFile) || isWithin(second.dataFile, first.dataFile))) {
        addValidationError(first, 'DATA_FILE überschneidet sich mit einer anderen Session.');
        addValidationError(second, 'DATA_FILE überschneidet sich mit einer anderen Session.');
      }
      if (first.botNumber && first.botNumber === second.botNumber) {
        addValidationError(first, 'BOT_NUMBER wird von einer anderen Session verwendet.');
        addValidationError(second, 'BOT_NUMBER wird von einer anderen Session verwendet.');
      }
    }
  }
  for (const instance of configuredInstances) {
    for (const other of instances) {
      if (instance.authDirectory && other.dataFile
        && (isWithin(instance.authDirectory, other.dataFile) || isWithin(other.dataFile, instance.authDirectory))) {
        addValidationError(instance, 'AUTH_DIRECTORY und DATA_FILE überschneiden sich.');
        addValidationError(other, 'AUTH_DIRECTORY und DATA_FILE überschneiden sich.');
      }
    }
  }

  return instances;
}

module.exports = { loadSessionDefinitions };
