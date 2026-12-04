const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

function normalizePhoneNumber(value, name) {
  const number = String(value || '').replace(/\D/g, '');
  if (!/^\d{7,15}$/.test(number)) {
    throw new Error(`${name} muss eine internationale Telefonnummer mit 7 bis 15 Ziffern sein.`);
  }
  return number;
}

function loadConfig(environment = process.env) {
  const ownerNumber = normalizePhoneNumber(environment.OWNER_NUMBER, 'OWNER_NUMBER');
  const botNumber = normalizePhoneNumber(environment.BOT_NUMBER, 'BOT_NUMBER');
  if (ownerNumber === botNumber) {
    throw new Error('BOT_NUMBER muss sich von OWNER_NUMBER unterscheiden.');
  }
  const ownerNumbers = [...new Set([
    ownerNumber,
    botNumber,
    ...(environment.OWNER_NUMBERS || '')
      .split(',')
      .map((number) => number.trim())
      .filter(Boolean)
      .map((number) => normalizePhoneNumber(number, 'OWNER_NUMBERS'))
  ])];
  const prefix = environment.COMMAND_PREFIX || '#';
  if (prefix.length > 3 || /\s/.test(prefix)) {
    throw new Error('COMMAND_PREFIX darf höchstens drei Zeichen lang sein und keine Leerzeichen enthalten.');
  }

  return {
    ownerNumber,
    ownerNumbers,
    botNumber,
    prefix,
    authDirectory: path.resolve(environment.AUTH_DIRECTORY || 'auth/bot-account'),
    dataFile: path.resolve(environment.DATA_FILE || 'data/bot-data.json'),
    logLevel: environment.LOG_LEVEL || 'info',
    sessionId: environment.VIOLETTE_SESSION_ID || '',
    sessionName: environment.VIOLETTE_SESSION_NAME || '',
    designId: environment.VIOLETTE_DESIGN_ID || '',
    designName: environment.VIOLETTE_DESIGN_NAME || '',
    season: environment.VIOLETTE_SEASON || '',
    tagline: environment.VIOLETTE_TAGLINE || '',
    replyStyle: environment.VIOLETTE_REPLY_STYLE === ''
      || environment.VIOLETTE_REPLY_STYLE === undefined
      ? undefined
      : Number(environment.VIOLETTE_REPLY_STYLE),
    menuImagePath: environment.VIOLETTE_MENU_IMAGE_PATH
      ? path.resolve(environment.VIOLETTE_MENU_IMAGE_PATH)
      : undefined,
    botNumbers: [...new Set(
      String(environment.VIOLETTE_BOT_NUMBERS || botNumber)
        .split(',')
        .map((number) => number.replace(/\D/g, ''))
        .filter((number) => /^\d{7,15}$/.test(number)),
    )],
  };
}

module.exports = { loadConfig, normalizePhoneNumber };
