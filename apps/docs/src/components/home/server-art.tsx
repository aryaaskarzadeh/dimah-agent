import type { ReactNode } from "react";
import { agentMark } from "../logo";

const plate =
  "M-126 -6 -12 -68 Q0 -74 12 -68 L126 -6 Q137 0 126 6 L12 68 Q0 74 -12 68 L-126 6 Q-137 0 -126 -6Z";
const edge =
  "M-131.5 0 Q-131.5 3 -126 6 L-12 68 Q0 74 12 68 L126 6 Q131.5 3 131.5 0";
const shell = `${edge} v32 Q131.5 35 126 38 L12 100 Q0 106 -12 100 L-126 38 Q-131.5 35 -131.5 32Z`;
const vents = Array.from({ length: 14 }, (_, i) => 38 + i * 5);

function ServerPlate({ y, top }: { y: number; top?: boolean }) {
  return (
    <g transform={`translate(288 ${y})`} strokeWidth=".95" stroke="#a9a8a4">
      <path d={shell} fill="url(#case)" />
      <path d={plate} fill="url(#lid)" />
      <path d={edge} stroke="white" fill="none" transform="translate(0 1.1)" />
      <path
        d={edge}
        stroke="#83817f"
        opacity=".4"
        fill="none"
        transform="translate(0 28)"
      />
      <g transform="matrix(1 -.545 0 1 0 87)" stroke="none">
        {vents.map((x) => (
          <rect
            key={x}
            x={x}
            y="-6"
            width="2.6"
            height="13"
            rx="1.3"
            fill="#605e5a"
          />
        ))}
        <rect x="110" y="-3" width="5" height="5" rx="2.5" fill="#979692" />
      </g>
      <g transform="matrix(1 .545 0 1 0 87)" stroke="none">
        <rect x="-116" y="-6" width="32" height="11" rx="4" fill="#bab9b5" />
        <rect x="-115" y="-5" width="30" height="9" rx="3" fill="#373634" />
        <path d="M-111 -.5h7m4 0h3m4 0h3" stroke="#ff733b" strokeWidth="3" />
        <rect x="-51" y="-3" width="22" height="5" rx="2.5" fill="#aaa9a5" />
        <circle cx="-19" cy="-.5" r="3" fill="#fa541c" />
      </g>
      {top ? (
        <>
          <path
            d={plate}
            fill="none"
            transform="scale(.915)"
            stroke="#d8d7d4"
          />
          <g
            transform="matrix(2.56 1.395 -2.56 1.395 -3 -48)"
            stroke="none"
            fillRule="evenodd"
          >
            <path d={agentMark} fill="#cd3800" transform="translate(.65 .65)" />
            <path d={agentMark} fill="#ff591e" />
          </g>
          <path
            d="M-104 0h6M-101 -1.6v3.2M98 0h6M101 -1.6v3.2M-3 -55h6M0 -56.6v3.2M-3 55h6M0 53.4v3.2"
            stroke="#a3a29f"
          />
        </>
      ) : (
        <>
          <path
            d={plate}
            transform="scale(.86)"
            strokeDasharray="3 4"
            fill="url(#warm)"
          />
          <path
            d={plate}
            transform="scale(.74)"
            stroke="#fa541c"
            fill="#ffede1"
          />
        </>
      )}
    </g>
  );
}

function Terminal({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={plate}
        transform="translate(0 18) scale(.34)"
        fill="#302b24"
        opacity=".26"
        filter="url(#blur)"
      />
      <g transform="scale(.34)" stroke="#aaa9a5" strokeWidth="2.6">
        <path d={shell} fill="url(#case)" />
        <path d={plate} fill="url(#lid)" />
      </g>
      <g
        transform="matrix(1.05 .57 -1.05 .57 0 -14)"
        fill="none"
        stroke="#353433"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </g>
  );
}

/** One shared isometric projection for the server, its traces and the three terminals. */
export function ServerArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 576 448"
      className="server-art"
      fill="none"
    >
      <defs>
        <pattern
          id="grid"
          width="72"
          height="39.2"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0 72 39.2M72 0 0 39.2"
            stroke="currentColor"
            strokeOpacity=".14"
            strokeWidth=".85"
          />
        </pattern>
        <radialGradient id="fade">
          <stop offset=".42" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="field">
          <ellipse cx="288" cy="224" rx="326" ry="224" fill="url(#fade)" />
        </mask>
        <linearGradient id="case">
          <stop stopColor="#d2d1ce" />
          <stop offset=".04" stopColor="#f4f3f0" />
          <stop offset=".44" stopColor="#e9e8e5" />
          <stop offset=".5" stopColor="#deddda" />
          <stop offset=".56" stopColor="#c5c4c0" />
          <stop offset=".96" stopColor="#dddcd9" />
          <stop offset="1" stopColor="#c2c1be" />
        </linearGradient>
        <linearGradient id="lid" x2="0.35" y2="1">
          <stop stopColor="#f2f1ee" />
          <stop offset=".8" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="core">
          <stop stopColor="#f54800" />
          <stop offset=".1" stopColor="#ff8648" />
          <stop offset=".47" stopColor="#ff671b" />
          <stop offset=".5" stopColor="#ffac69" />
          <stop offset=".56" stopColor="#fa4b00" />
          <stop offset="1" stopColor="#f03a00" />
        </linearGradient>
        <radialGradient id="warm">
          <stop stopColor="#ff5500" />
          <stop offset="1" stopColor="#ff762c" stopOpacity=".08" />
        </radialGradient>
        <filter id="blur" x="-35%" y="-50%" width="170%" height="200%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>
      <path d="M0 0H576V448H0z" fill="url(#grid)" mask="url(#field)" />
      <g stroke="currentColor" opacity=".42">
        <path d="M104 117.6h8m-4 -4v8M392 39.2h8m-4 -4v8M500 235.2h8m-4 -4v8M104 352.8h8m-4 -4v8M356 392h8m-4 -4v8" />
      </g>
      <g stroke="#adaca8" strokeWidth="1.25" strokeLinejoin="round">
        <path d="M72 235.2 144 274.4 216 235.2M360 235.2 504 156.8V98M360 274.4 504 352.8" />
        <path
          d="M198 304 144 333.2 108 313.6 72 333.2M396 254.8 450 225.4 504 254.8 540 235.2M180 196 108 156.8V117.6"
          strokeDasharray="3 4"
        />
        <path
          d="M144 274.4 216 235.2M414 205.8 504 156.8V108M450 323.4 504 352.8"
          stroke="#ff6426"
          strokeWidth="1.6"
        />
      </g>
      <g fill="#ff591e" stroke="var(--background)" strokeWidth="2">
        <circle cx="144" cy="274.4" r="4.5" />
        <circle cx="504" cy="156.8" r="4.5" />
        <circle cx="450" cy="323.4" r="4.5" />
        <circle cx="108" cy="156.8" r="3.6" />
        <circle cx="504" cy="254.8" r="3.6" />
        <circle cx="144" cy="333.2" r="3.6" />
      </g>
      <Terminal x={72} y={225}>
        <path d="M5 4h14q2 0 2 2v10q0 2 -2 2H9l-6 4V6q0 -2 2 -2zM8 9h8M8 13h5" />
      </Terminal>
      <Terminal x={504} y={88}>
        <path d="M21 5a6 6 0 0 1 -7.5 7.5L6 20a2 2 0 0 1 -3 -3l7.5 -7.5A6 6 0 0 1 18 2l-4 4 3 3z" />
      </Terminal>
      <Terminal x={504} y={343}>
        <ellipse cx="12" cy="5" rx="9" ry="3.5" />
        <path d="M3 5v14a9 3.5 0 0 0 18 0V5M3 12a9 3.5 0 0 0 18 0" />
      </Terminal>
      <path
        d={plate}
        transform="translate(288 317)"
        fill="#302b24"
        opacity=".19"
        filter="url(#blur)"
      />
      <ServerPlate y={272} />
      <g transform="translate(288 208)">
        <path
          d={plate}
          transform="translate(0 40) scale(.92)"
          opacity=".68"
          fill="url(#warm)"
          filter="url(#blur)"
        />
        <g transform="scale(.96)" stroke="#e3460a" strokeWidth="1.3">
          <path
            d={`${edge} v18 Q131.5 21 126 24 L12 86 Q0 92 -12 86 L-126 24 Q-131.5 21 -131.5 18Z`}
            fill="url(#core)"
          />
          <path d={edge} transform="translate(0 5)" stroke="#ffba7d" />
        </g>
        <path
          d={plate}
          transform="scale(.96)"
          fill="url(#core)"
          stroke="#e74000"
        />
        <path
          d={plate}
          transform="scale(.91)"
          fill="#ff8c4b"
          stroke="#ffc096"
        />
        <path
          d={plate}
          transform="scale(.75)"
          fill="#ec4d09"
          stroke="#ffd0b6"
          strokeDasharray="3 5"
        />
      </g>
      <path
        d="M162 155v51m252 -51v51M162 228v43m252 -43v43M288 223v49m0 22v45"
        stroke="#fb5c1f"
        strokeDasharray="3 4"
        strokeWidth="1.25"
      />
      <ServerPlate y={118} top />
    </svg>
  );
}
