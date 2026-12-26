// Lets Node resolve the extensionless imports that Next uses.
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith(".") && !/\\.[a-z]+$/.test(s)) { try { return await next(s + ".ts", c); } catch {} }
  return next(s, c);
}`));
