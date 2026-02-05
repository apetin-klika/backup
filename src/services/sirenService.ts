/**
 * Siren Function States that are NOT considered "Red" (i.e., active alarm states)
 */
const sirenFunctionStatesNotRed = ['Armed', 'Standby', 'Cancel', 'Reset'] as const;

/**
 * Determines if the siren function state indicates an active alarm (red state).
 * @param state - The current siren function state.
 * @returns True if the state is considered "red" (active alarm), false otherwise.
 */
export const isSirenFunctionStateRed = (state: string | null | undefined): boolean => {
  if (!state) return false;
  return !sirenFunctionStatesNotRed.includes(state as typeof sirenFunctionStatesNotRed[number]);
};
