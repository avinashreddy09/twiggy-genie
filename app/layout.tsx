import "@fontsource-variable/fraunces";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata = { title: "Genie · Twiggy" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={GeistSans.variable}><body>{children}</body></html>;
}
