import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/cairo";
import "./globals.css";
export const metadata = {
  title: "Kora | Play football in Nador",
  description:
    "Join a balanced 5v5, 6v6 or 7v7 football match in Nador, even if you don't have a team. Adults only. Moroccan national ID check required.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
