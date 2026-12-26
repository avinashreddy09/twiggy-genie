// What the model is allowed to see. place_order and the confirm/override fields never appear.
const str = { type: "string" }, num = { type: "number" }, bool = { type: "boolean" };
const fn = (name: string, description: string, properties: object = {}, required: string[] = []) =>
  ({ type: "function" as const, function: { name, description, parameters: { type: "object", properties, required } } });

export const MODEL_TOOLS = [
  fn("find_dish", "Find a dish by name or kind (biryani, dessert, chinese, jain, spicy veg) across all restaurants that deliver to the user, best rated first. Use this whenever the user names a food.", { query: str, maxPrice: num }, ["query"]),
  fn("search_restaurants", "Search restaurants.", { cuisine: str, vegOnly: bool, maxPrice: num, minRating: num, maxEta: num, includeClosed: bool, city: str }),
  fn("get_menu", "List a restaurant's dishes.", { restaurantId: str }, ["restaurantId"]),
  fn("add_to_cart", "Add a quantity of a dish.", { dishId: str, quantity: { type: "integer" } }, ["dishId", "quantity"]),
  fn("remove_from_cart", "Remove a dish from the cart.", { dishId: str }, ["dishId"]),
  fn("view_cart", "Show the cart."),
  fn("swap_dish", "Replace a dish in the cart with another. Use this for every swap.", { removeDishId: str, addDishId: str, addRestaurantId: str, quantity: { type: "integer" } }, ["removeDishId", "addDishId", "addRestaurantId"]),
  fn("preview_order", "Show the order preview. The app asks the user to approve it."),
  fn("track_order", "Get an order's status.", { orderId: str }, ["orderId"]),
  fn("cancel_order", "Cancel an order.", { orderId: str }, ["orderId"]),
];

const HIDDEN = new Set(["confirmationId", "overrideToken", "requiresConfirmation", "description"]);
export function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !HIDDEN.has(k)).map(([k, v]) => [k, sanitize(v)]));
  }
  return value;
}
