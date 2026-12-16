import "@fontsource-variable/dm-sans";
import "./style.css";
import { ShopProvider } from "./shop";

export const metadata = {
  title: {
    default: "NexaMart | Shop independent stores",
    template: "%s | NexaMart",
  },
  description:
    "Discover electronics, fashion and home goods from independent sellers.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ShopProvider>{children}</ShopProvider>
      </body>
    </html>
  );
}
