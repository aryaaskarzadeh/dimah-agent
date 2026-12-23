import { ogColors as colors } from "@/components/og/colors";
import { ogFonts } from "@/components/og/render-image";

/**
 * A still of a named-agent turn: the browser sends a name, the server
 * decides, the usage plugin holds credits, then the model streams.
 */
export function TurnPanel() {
  return (
    <div
      style={{
        backgroundColor: colors.paper,
        border: `1px solid ${colors.line}`,
        borderRadius: 24,
        boxShadow:
          "0 1px 2px rgba(0,0,0,0.04), 0 24px 48px -16px rgba(0,0,0,0.14)",
        display: "flex",
        flexDirection: "column",
        fontFamily: ogFonts.sans,
        gap: 14,
        padding: 20,
        width: 384,
      }}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          justifyContent: "space-between",
          paddingInline: 4,
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 500 }}>Named turn</div>
        <div
          style={{
            alignItems: "center",
            color: colors.inkMuted,
            display: "flex",
            fontSize: 15,
            gap: 8,
          }}
        >
          <div
            style={{
              backgroundColor: colors.success,
              borderRadius: 999,
              height: 8,
              width: 8,
            }}
          />
          Server decides
        </div>
      </div>

      <Step
        label="Browser"
        detail="POST /api/agent/support"
        note="agent name only"
      />
      <Step
        label="Server"
        detail="subject · policy · connect"
        note="model stays here"
      />
      <Step label="Usage" detail="hold 80 of 100" note="reserve, then settle" />
      <Step label="Model" detail="streamText" note="tools after the filter" />
    </div>
  );
}

function Step({
  label,
  detail,
  note,
}: {
  label: string;
  detail: string;
  note: string;
}) {
  return (
    <div
      style={{
        border: `1px solid ${colors.line}`,
        borderRadius: 14,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: "12px 16px",
      }}
    >
      <div
        style={{
          color: colors.inkMuted,
          fontSize: 13,
          fontWeight: 500,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: ogFonts.mono,
          fontSize: 16,
          fontWeight: 500,
        }}
      >
        {detail}
      </div>
      <div style={{ color: colors.inkMuted, fontSize: 14 }}>{note}</div>
    </div>
  );
}
