// The same answer as a person wants it: the radio on one line, lists a row each.
const cell = (value) => (value === null || value === undefined || value === '' ? '-' : typeof value === 'object' ? JSON.stringify(value) : String(value));

const radioLine = (r) => [
  `power ${r.power}`,
  `${r.freq_khz} kHz ${r.mode}`,
  r.network !== 'hf' ? `${r.network} ${r.room ?? ''}`.trim() : null,
  `link ${r.link}`,
  r.receiver || null,
  r.s_meter_db === null || r.s_meter_db === undefined ? 'S -' : `S ${r.s_meter_db} dBm`,
  { voice: 'voice', silent: 'carrier, no sound', doubtful: 'faint sound' }[r.sound] ?? null,
  r.scanning ? (r.scan_holding ? 'scan: holding' : 'scanning') : null,
  r.decoder ? `decoder ${r.decoder}` : null,
  r.waiting_for_yes ? `waiting for SÌ: ${r.waiting_for_yes}` : null,
].filter(Boolean).join(' | ');

export function print(result) {
  if (result.freq_khz !== undefined && result.power !== undefined) return radioLine(result);
  if (result.dialHz !== undefined) return `power ${result.power} | ${result.dialHz / 1000} kHz ${result.emission} | link ${result.link} | ${result.receiverName}`;
  const out = [];
  for (const [name, value] of Object.entries(result)) {
    if (name === 'ok' || name.startsWith('untrusted')) continue;
    if (Array.isArray(value)) {
      out.push(`${name}:`);
      for (const item of value) {
        out.push(`  ${typeof item === 'object' && item ? Object.entries(item).map(([k, v]) => `${k} ${cell(v)}`).join('  ') : cell(item)}`);
      }
    } else {
      out.push(`${name}: ${cell(value)}`);
    }
  }
  return out.join('\n') || 'ok';
}
