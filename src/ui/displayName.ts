// Remove only legacy demo suffixes from displayed names, not arbitrary user text.
export function displayName(value: string): string {
  const clean = value
    .replace(/(?:\s*[（({｛]\s*(?:演示|模拟|demo)\s*[）)}｝])+\s*$/iu, "")
    .trimEnd();
  return clean || value;
}
