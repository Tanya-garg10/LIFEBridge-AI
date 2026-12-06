import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  iconOnly?: boolean;
}

/**
 * Original LIFEBridge AI mark combining:
 * - A spanning bridge arch (#3B82F6)
 * - A live heartbeat line (#22D3EE)
 * - An intelligent apex connection node (#FF8A3D)
 */
export const BrandLogo = React.memo(function BrandLogo({
  compact = false,
  iconOnly = false,
}: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#0B1220" />
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          stroke="#22D3EE"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
        {/* Bridge arch */}
        <path
          d="M6.5 27.5C11 16 29 16 33.5 27.5"
          stroke="#3B82F6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Node-to-bridge vertical link */}
        <path
          d="M20 12.5V17.5"
          stroke="#22D3EE"
          strokeOpacity="0.6"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Heartbeat line */}
        <path
          d="M7 22.5H13L15.8 16L20 27L23 19L25.4 22.5H33"
          stroke="#22D3EE"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Intelligent apex connection node */}
        <circle cx="20" cy="10.5" r="3" fill="#FF8A3D" />
        <circle cx="20" cy="10.5" r="5.5" stroke="#FF8A3D" strokeOpacity="0.25" strokeWidth="1" />
      </svg>
      {!iconOnly && (
        <span className="font-semibold tracking-tight text-[#F8FAFC] text-[17px] whitespace-nowrap shrink-0">
          {compact ? (
            'LIFEBridge'
          ) : (
            <>
              LIFEBridge <span className="text-[#22D3EE]">AI</span>
            </>
          )}
        </span>
      )}
    </span>
  );
});
