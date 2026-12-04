'use strict';

const STATUS_STYLE = {
  starting: ['STARTING', '\u001b[36m'],
  online: ['ONLINE', '\u001b[32m'],
  reconnecting: ['RECONNECTING', '\u001b[33m'],
  offline: ['OFFLINE', '\u001b[90m'],
  error: ['ERROR', '\u001b[31m'],
};
const RESET = '\u001b[0m';

function sessionNumberLabel(id) {
  const suffix = String(id || '').match(/(\d+)$/);
  return suffix ? `Session ${suffix[1].padStart(3, '0')}` : 'Session';
}

function renderSessionDashboard(sessions, useColor = true) {
  const lines = [
    '┌─ Violette bot sessions ─────────────────────────────────────────────',
  ];

  for (const session of sessions) {
    const [label, color] = STATUS_STYLE[session.status] || STATUS_STYLE.error;
    const state = useColor ? `${color}${label}${RESET}` : label;
    const design = session.design?.season || 'Season n/a';
    const identity = `${session.name} · ${design} · ${sessionNumberLabel(session.id)} (${session.id})`;
    const phone = session.botNumber || 'Nummer nicht konfiguriert';
    lines.push(`│ ${identity}`);
    lines.push(`│   Bot: ${phone}   Zustand: ${state}`);
    if (session.reason) lines.push(`│   Grund: ${session.reason}`);
  }

  lines.push('└─────────────────────────────────────────────────────────────────────');
  return lines.join('\n');
}

module.exports = { renderSessionDashboard, sessionNumberLabel };
