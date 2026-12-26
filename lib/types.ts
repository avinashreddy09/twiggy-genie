export type Dish = { id: string; name: string; price: number; veg: boolean; allergens: string[]; restaurant: string };
export type Tool = { name: string; args: string; status: "running" | "success" | "error"; error?: string };
export type Msg = { id: string; role: "user" | "assistant" | "tool"; tool?: Tool };
export type Cart = Record<string, number>;
export type PreviewInfo = { items?: unknown[]; total?: number; etaMinutes?: number; overBudget?: boolean; userBudget?: number };
export type AgentEvent =
  | { type: "message"; id: string } | { type: "token"; id: string; token: string } | { type: "message_end"; id: string; pending?: string }
  | { type: "tool_start"; id: string; name: string; args: string } | { type: "tool_result"; id: string; ok: boolean; error?: string }
  | { type: "cart_update"; dishId: string; qty: number; dish?: Dish } | ({ type: "preview" } & PreviewInfo);
