import { Logo } from "@/components/logo";
import { ogColors } from "./colors";

export function BrandMark({ size }: { size: number }) {
  return <Logo size={size} color={ogColors.signal} />;
}
