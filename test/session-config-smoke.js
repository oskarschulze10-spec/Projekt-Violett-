'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadSessionDefinitions } = require('../sessions/loader');
const { renderSessionDashboard } = require('../sessions/dashboard');

const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'violette-sessions-'));
const sessionDirectory = path.join(projectRoot, 'sessions');
const designsDirectory = path.join(sessionDirectory, 'designs');
fs.mkdirSync(designsDirectory, { recursive: true });

const environment = {
  BOT_NUMBER_1: '0000001',
  OWNER_NUMBER_1: '0000002',
  BOT_NUMBER_2: '0000003',
  OWNER_NUMBER_2: '0000004',
};
const manifestPath = path.join(sessionDirectory, 'instances.json');

function writeManifest(instances) {
  fs.writeFileSync(manifestPath, JSON.stringify({ instances }));
}

function instance(id, number, suffix = id) {
  return {
    id,
    name: id,
    botNumberEnv: `BOT_NUMBER_${number}`,
    ownerNumberEnv: `OWNER_NUMBER_${number}`,
    authDirectory: `auth/${suffix}`,
    dataFile: `data/${suffix}.json`,
    designId: 'season-002',
  };
}

try {
  fs.writeFileSync(path.join(designsDirectory, 'season-002.json'), JSON.stringify({
    displayName: 'Test Design',
    season: 'Season 002',
    replyStyle: 2,
  }));
  writeManifest([instance('violette-01', 1), instance('violette-02', 2)]);
  const sessions = loadSessionDefinitions({ projectRoot, filePath: manifestPath, environment });
  assert.strictEqual(sessions.length, 2);
  assert.notStrictEqual(sessions[0].authDirectory, sessions[1].authDirectory);
  assert.notStrictEqual(sessions[0].dataFile, sessions[1].dataFile);
  assert.strictEqual(sessions[0].design.season, 'Season 002');
  assert.strictEqual(sessions[1].design.replyStyle, 2);
  const dashboard = renderSessionDashboard([
    { ...sessions[0], status: 'online', reason: '' },
    { ...sessions[1], status: 'error', reason: 'Konfiguration fehlt.' },
  ], false);
  assert.match(dashboard, /Session 001/);
  assert.match(dashboard, /Season 002/);
  assert.match(dashboard, /Bot: 0000001/);
  assert.match(dashboard, /ONLINE/);
  assert.match(dashboard, /ERROR/);
  assert.match(dashboard, /Konfiguration fehlt/);
  assert.match(renderSessionDashboard([{ ...sessions[0], status: 'reconnecting' }]), /\u001b\[33mRECONNECTING/);

  writeManifest([instance('violette-01', 1), instance('violette-02', 2, 'violette-01')]);
  const overlapping = loadSessionDefinitions({ projectRoot, filePath: manifestPath, environment });
  assert.match(overlapping[0].error, /AUTH_DIRECTORY überschneidet/);
  assert.match(overlapping[1].error, /AUTH_DIRECTORY überschneidet/);
  writeManifest([instance('violette-01', 1), { ...instance('violette-02', 2), botNumberEnv: 'BOT_NUMBER_1' }]);
  const duplicateNumbers = loadSessionDefinitions({ projectRoot, filePath: manifestPath, environment });
  assert.match(duplicateNumbers[0].error, /BOT_NUMBER wird von einer anderen Session verwendet/);
  assert.match(duplicateNumbers[1].error, /BOT_NUMBER wird von einer anderen Session verwendet/);

  const missingFirstNumber = { ...environment };
  delete missingFirstNumber.BOT_NUMBER_1;
  writeManifest([instance('violette-01', 1), instance('violette-02', 2)]);
  const partialConfiguration = loadSessionDefinitions({
    projectRoot,
    filePath: manifestPath,
    environment: missingFirstNumber,
  });
  assert.match(partialConfiguration[0].error, /Umgebungsvariable fehlt/);
  assert.strictEqual(partialConfiguration[1].error, '');
  assert.strictEqual(partialConfiguration[1].botNumber, '0000003');

  const designPresets = ['season-004', 'season-005', 'season-006'].map((designId) => (
    JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'sessions', 'designs', `${designId}.json`), 'utf8'))
  ));
  assert.strictEqual(new Set(designPresets.map((design) => design.displayName)).size, 3);
  assert.strictEqual(new Set(designPresets.map((design) => design.season)).size, 3);
  assert.strictEqual(new Set(designPresets.map((design) => design.replyStyle)).size, 3);
  console.log('Session configuration smoke tests passed.');
} finally {
  fs.rmSync(projectRoot, { recursive: true, force: true });
}
