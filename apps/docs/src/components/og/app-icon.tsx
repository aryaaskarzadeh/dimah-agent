import { BrandMark } from "./brand-mark";
import { ogColors } from "./colors";

export function AppIcon({ size }: { size: number }) {
  return (
    <div
      style={{
        alignItems: "center",
        backgroundColor: ogColors.paper,
        display: "flex",
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <BrandMark size={Math.round(size * 0.8)} />
    </div>
  );
}
