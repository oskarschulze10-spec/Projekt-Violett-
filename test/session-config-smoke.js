'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadSessionDefinitions } = require('../sessions/loader');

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

  writeManifest([instance('violette-01', 1), instance('violette-02', 2, 'violette-01')]);
  assert.throws(
    () => loadSessionDefinitions({ projectRoot, filePath: manifestPath, environment }),
    /eigenen, nicht überlappenden AUTH_DIRECTORY/,
  );
  writeManifest([instance('violette-01', 1), { ...instance('violette-02', 2), botNumberEnv: 'BOT_NUMBER_1' }]);
  assert.throws(
    () => loadSessionDefinitions({ projectRoot, filePath: manifestPath, environment }),
    /eindeutige Bot-Nummer/,
  );
  console.log('Session configuration smoke tests passed.');
} finally {
  fs.rmSync(projectRoot, { recursive: true, force: true });
}
