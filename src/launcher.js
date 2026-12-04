'use strict';

const { spawn } = require('child_process');
const path = require('path');
const dotenv = require('dotenv');
const { loadSessionDefinitions } = require('../sessions/loader');

dotenv.config();

const projectRoot = path.resolve(__dirname, '..');
const entry = path.join(__dirname, 'index.js');
const children = new Set();
let stopping = false;
let finalExitCode = 0;
const restartTimers = new Set();

function finishIfStopped() {
  if (stopping && children.size === 0) process.exitCode = 0;
}

function startProcess(instance) {
  if (stopping) return;
  const instanceName = instance ? `${instance.name} (${instance.design.season})` : 'Bot';
  const childEnvironment = { ...process.env, VIOLETTE_LAUNCHER: '1' };
  if (instance) {
    Object.assign(childEnvironment, {
      OWNER_NUMBER: instance.ownerNumber,
      OWNER_NUMBERS: instance.ownerNumbers.join(','),
      BOT_NUMBER: instance.botNumber,
      AUTH_DIRECTORY: instance.authDirectory,
      DATA_FILE: instance.dataFile,
      VIOLETTE_SESSION_ID: instance.id,
      VIOLETTE_SESSION_NAME: instance.name,
      VIOLETTE_DESIGN_ID: instance.design.id,
      VIOLETTE_DESIGN_NAME: instance.design.displayName,
      VIOLETTE_SEASON: instance.design.season,
      VIOLETTE_TAGLINE: instance.design.tagline,
      VIOLETTE_REPLY_STYLE: instance.design.replyStyle === undefined ? '' : String(instance.design.replyStyle),
      VIOLETTE_MENU_IMAGE_PATH: instance.design.bannerPath,
    });
  }

  console.log(`[Violette Launcher] Starte ${instanceName} …`);
  const child = spawn(process.execPath, [entry], {
    cwd: projectRoot,
    env: childEnvironment,
    stdio: 'inherit',
    windowsHide: false,
  });
  children.add(child);
  let spawnFailed = false;

  child.once('error', (error) => {
    spawnFailed = true;
    console.error(`[Violette Launcher] ${instanceName} konnte nicht gestartet werden:`, error);
  });

  child.once('close', (code, signal) => {
    children.delete(child);
    if (stopping) {
      finishIfStopped();
      return;
    }

    if (code === 75) {
      console.log(`[Violette Launcher] Update für ${instanceName} erkannt. Starte neu …`);
      const timer = setTimeout(() => {
        restartTimers.delete(timer);
        startProcess(instance);
      }, 1200);
      restartTimers.add(timer);
      return;
    }

    if (signal || spawnFailed || (code !== null && code !== 0)) {
      console.error(`[Violette Launcher] ${instanceName} wurde unerwartet beendet.`);
      finalExitCode = 1;
    }

    if (children.size === 0 && restartTimers.size === 0) process.exitCode = finalExitCode;
  });
}

function stop(signal) {
  if (stopping) return;
  stopping = true;
  for (const timer of restartTimers) clearTimeout(timer);
  restartTimers.clear();
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
  finishIfStopped();
}

process.once('SIGINT', () => stop('SIGINT'));
process.once('SIGTERM', () => stop('SIGTERM'));

const instances = loadSessionDefinitions({ projectRoot });
if (instances) {
  console.log(`[Violette Launcher] Starte ${instances.length} konfigurierte Bot-Instanz(en) parallel.`);
  for (const instance of instances) startProcess(instance);
} else {
  startProcess(null);
}
