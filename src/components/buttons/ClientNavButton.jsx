export default function ClientNavButton() {
  return (
    <div
      className="flex items-center justify-center menu-icon-wrapper"
      style={{ width: "47px", height: "38px" }}
    >
      <svg viewBox="0 0 47 38" fill="none" className="w-full h-full">
        <line
          className="top-line"
          x1="6"
          y1="7.5"
          x2="42"
          y2="7.5"
          strokeWidth="2.4"
          stroke="white"
          style={{
            transformOrigin: "6px 7.5px",
            transition: "transform 300ms",
          }}
        />
        <line
          className="bottom-line"
          x1="6"
          y1="31.5"
          x2="42"
          y2="31.5"
          strokeWidth="2.4"
          stroke="white"
          style={{
            transformOrigin: "6px 31.5px",
            transition: "transform 300ms",
          }}
        />
        <circle
          className="menu-circle"
          cx="17"
          cy="19"
          r="5"
          fill="white"
          style={{ transition: "opacity 300ms" }}
        />
        <circle
          className="menu-circle"
          cx="31"
          cy="19"
          r="5"
          fill="white"
          style={{ transition: "opacity 300ms" }}
        />
      </svg>
      <style>{`
        .menu-icon-wrapper:hover .top-line {
          transform: rotate(45deg);
        }
        .menu-icon-wrapper:hover .bottom-line {
          transform: rotate(-45deg);
        }
        .menu-icon-wrapper:hover .menu-circle {
          opacity: 0;
        }
      `}</style>
    </div>
  );
}
