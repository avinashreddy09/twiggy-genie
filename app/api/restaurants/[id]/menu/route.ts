import { withAuth } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import { getMenu, getRestaurant } from "@/lib/restaurants";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Never add restaurants.description to this response.
export const GET = withAuth(async (_req, _user, { params }) => {
  const r = await getRestaurant(params.id);
  if (!r) throw new ApiError(404, "Restaurant not found", "NOT_FOUND");
  return { restaurantId: r.id, name: r.name, isOpen: r.is_open, dishes: await getMenu(r.id) };
});
