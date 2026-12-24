import { HomeLayout } from "fumadocs-ui/layouts/home";
import { baseOptions } from "@/lib/layout.shared";

export default function Layout({ children }: LayoutProps<"/blog">) {
  const base = baseOptions();

  return (
    <HomeLayout
      {...base}
      nav={{
        ...base.nav,
        transparentMode: "top",
      }}
    >
      {children}
    </HomeLayout>
  );
}
