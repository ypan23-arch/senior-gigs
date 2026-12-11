import type { JobPhysicalRequirements } from "../domain/types.ts";

// Explicit classroom scenarios, not verified employer promises. Column order:
// letters required, phone tasks required, hands-on guidance, take-home allowed, quiet.
// Do not derive these from a job category; real employers must confirm each one.
const scenarios: Record<
  string,
  [
    boolean | null,
    boolean | null,
    boolean | null,
    boolean | null,
    boolean | null,
  ]
> = {
  beans: [false, false, true, false, true],
  shop: [true, false, true, false, false],
  folding: [true, false, true, true, false],
  threads: [false, false, true, true, false],
  market: [true, true, true, false, false],
  warehouse: [true, true, true, false, false],
  rice: [false, false, true, false, true],
  tea: [false, false, true, false, true],
  produce: [false, false, true, false, false],
  inspection: [true, false, true, false, false],
  sewing: [false, false, false, true, true],
  dishes: [false, false, true, false, false],
  kitchen: [false, false, true, false, false],
  serving: [false, false, true, false, false],
  banquet: [false, false, true, false, false],
  office: [null, null, null, false, true],
  courtyard: [false, false, true, false, null],
  guestroom: [true, true, true, false, true],
  home: [false, true, false, false, null],
  penpack: [true, false, true, true, false],
};
export function seedWorkNeeds(id: string): Partial<JobPhysicalRequirements> {
  const [
    requiresEnglishLetters,
    requiresWorkApps,
    guidanceAvailable,
    takeHomeAvailable,
    quietEnvironment,
  ] = scenarios[id] ?? [null, null, null, null, null];
  return {
    requiresEnglishLetters,
    requiresWorkApps,
    guidanceAvailable,
    takeHomeAvailable,
    quietEnvironment,
  };
}
