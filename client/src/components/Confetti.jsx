const COLORS = ["#6366f1", "#a855f7", "#ec4899", "#22d3ee", "#34d399", "#fbbf24"];

export default function Confetti({ count = 60 }) {
  const pieces = Array.from({ length: count }, (_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.4;
    const duration = 2 + Math.random() * 1.4;
    const color = COLORS[i % COLORS.length];
    const rotate = Math.random() * 360;
    const size = 6 + Math.random() * 6;
    return (
      <span
        key={i}
        className="confetti-piece"
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          background: color,
          width: size,
          height: size * 0.4,
          transform: `rotate(${rotate}deg)`,
        }}
      />
    );
  });

  return <div className="confetti-wrap">{pieces}</div>;
}
