// The browser has one speech queue. Only its current owner may cancel it.
let current: { owner: symbol; stop: () => void } | null = null;

export function claimSpeech(owner: symbol, stop: () => void) {
  if (current && current.owner !== owner) current.stop();
  current = { owner, stop };
}
export function ownsSpeech(owner: symbol) {
  return current?.owner === owner;
}
export function releaseSpeech(owner: symbol) {
  if (!ownsSpeech(owner)) return false;
  current = null;
  return true;
}
