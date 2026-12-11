import type { MatchReason } from "./types.ts";

// Each criterion has one display direction. The matcher still retains all
// mismatches and unknowns for ranking and strict filtering.
const direction: Record<string, "fit" | "caution"> = {
  seated: "fit",
  requiresEnglishLetters: "fit",
  takeHomeAvailable: "fit",
  quietEnvironment: "fit",
  stairs: "caution",
  print: "caution",
  standing: "caution",
  lift: "caution",
  hours: "caution",
  distance: "caution",
  time: "caution",
  temporary: "caution",
};

export function displayConditions(reasons: MatchReason[]): MatchReason[] {
  const seen = new Set<string>();
  return reasons
    .filter((reason) => {
      if (direction[reason.key] !== reason.kind || seen.has(reason.key))
        return false;
      seen.add(reason.key);
      return true;
    })
    .sort(
      (a, b) => Number(a.kind === "caution") - Number(b.kind === "caution"),
    );
}
