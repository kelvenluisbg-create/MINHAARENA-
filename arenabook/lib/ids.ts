export function uid(prefix = 'id') {
  // Not crypto-strong; ok for MVP demo.
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}
