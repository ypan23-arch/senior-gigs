import { useState } from "react";

// Unsaved edits live only while the form is open; only explicit saves persist.
export function useFormState<T>(initial: T) {
  const [value, update] = useState(initial);
  return { value, update, discard: () => update(initial) };
}
