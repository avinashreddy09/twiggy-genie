// Sets a line to an exact quantity. Increases go through addItem so every guardrail runs.
export async function applyQuantity(current: number, target: number, ops: {
  add: (delta: number) => Promise<unknown>; lower: (quantity: number) => Promise<unknown>; remove: () => Promise<unknown>;
}) {
  if (target === 0) await ops.remove();
  else if (target > current) await ops.add(target - current);
  else if (target < current) await ops.lower(target);
}
