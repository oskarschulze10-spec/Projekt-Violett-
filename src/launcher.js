'use strict';

const { spawn } = require('child_process');
const path = require('path');
const dotenv = require('dotenv');
const { loadSessionDefinitions } = require('../sessions/loader');
const { renderSessionDashboard } = require('../sessions/dashboard');

dotenv.config();

const projectRoot = path.resolve(__dirname, '..');
const entry = path.join(__dirname, 'index.js');
const children = new Set();
let stopping = false;
let finalExitCode = 0;
const restartTimers = new Set();

function showDashboard(sessions) {
  console.log(renderSessionDashboard(sessions));
}

function updateSession(session, status, reason, sessions) {
  if (session.status === status && session.reason === reason) return;
  session.status = status;
  session.reason = reason;
  showDashboard(sessions);
}

function finishIfStopped() {
  if (stopping && children.size === 0) process.exitCode = 0;
}

function startProcess(instance, session, sessions) {
  if (stopping) return;
  const childEnvironment = { ...process.env, VIOLETTE_LAUNCHER: '1' };
  childEnvironment.VIOLETTE_BOT_NUMBERS = sessions
    .filter((candidate) => !candidate.error && candidate.botNumber)
    .map((candidate) => candidate.botNumber)
    .join(',');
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

  updateSession(session, 'starting', 'Prozess wird gestartet.', sessions);
  const child = spawn(process.execPath, [entry], {
    cwd: projectRoot,
    env: childEnvironment,
    stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
    windowsHide: false,
  });
  children.add(child);
  let spawnFailed = false;

  child.on('message', (message) => {
    if (message?.type !== 'session-status' || typeof message.status !== 'string') return;
    if (!['starting', 'online', 'reconnecting', 'offline', 'error'].includes(message.status)) return;
    updateSession(
      session,
      message.status,
      typeof message.reason === 'string' ? message.reason : '',
      sessions,
    );
  });

  child.once('error', (error) => {
    spawnFailed = true;
    updateSession(session, 'error', `Prozess konnte nicht gestartet werden: ${error.message}`, sessions);
    finalExitCode = 1;
  });

  child.once('close', (code, signal) => {
    children.delete(child);
    if (stopping) {
      updateSession(session, 'offline', 'Beendet.', sessions);
      finishIfStopped();
      return;
    }

    if (code === 75) {
      updateSession(session, 'starting', 'Update erkannt; Neustart wird vorbereitet.', sessions);
      const timer = setTimeout(() => {
        restartTimers.delete(timer);
        startProcess(instance, session, sessions);
      }, 1200);
      restartTimers.add(timer);
      return;
    }

    if (signal || spawnFailed || (code !== null && code !== 0)) {
      finalExitCode = 1;
      const reason = session.status === 'error' && session.reason
        ? session.reason
        : `Prozess unerwartet beendet${signal ? ` (Signal ${signal})` : ` (Exit-Code ${code})`}.`;
      updateSession(session, 'error', reason, sessions);
    } else {
      updateSession(session, 'offline', 'Prozess beendet.', sessions);
    }

    if (children.size === 0 && restartTimers.size === 0) process.exitCode = finalExitCode;
  });
}

function stop(signal, sessions) {
  if (stopping) return;
  stopping = true;
  for (const timer of restartTimers) clearTimeout(timer);
  restartTimers.clear();
  for (const session of sessions) {
    if (session.status !== 'offline') {
      updateSession(session, 'offline', 'Beenden angefordert.', sessions);
    }
  }
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
  finishIfStopped();
}

let instances;
let configurationError;
try {
  instances = loadSessionDefinitions({ projectRoot });
} catch (error) {
  configurationError = error.message;
}

if (configurationError) {
  const sessions = [{
    id: 'configuration',
    name: 'Session-Konfiguration',
    status: 'error',
    reason: configurationError,
  }];
  showDashboard(sessions);
  process.exitCode = 1;
} else {
  const configuredInstances = instances || [{
    id: 'legacy-001',
    name: 'Legacy-Bot',
    botNumber: String(process.env.BOT_NUMBER || '').replace(/\D/g, ''),
    design: { season: process.env.VIOLETTE_SEASON || 'Legacy' },
  }];
  const sessions = configuredInstances.map((instance) => ({
    ...instance,
    status: instance.error ? 'error' : 'starting',
    reason: instance.error || '',
  }));
  process.once('SIGINT', () => stop('SIGINT', sessions));
  process.once('SIGTERM', () => stop('SIGTERM', sessions));
  showDashboard(sessions);

  if (instances === null) {
    startProcess(null, sessions[0], sessions);
  } else {
    for (let index = 0; index < instances.length; index += 1) {
      if (instances[index].error) continue;
      startProcess(instances[index], sessions[index], sessions);
    }
    if (instances.every((instance) => instance.error)) process.exitCode = 1;
  }
}
