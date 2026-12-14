const BARS = [0.42, 0.78, 0.34, 0.92, 0.55, 0.7, 0.28, 0.86, 0.48, 0.66, 0.36, 0.8, 0.5, 0.74, 0.3];

/**
 * Decorative equalizer. Heights and delays are fixed constants so the server
 * and the client render identical markup.
 */
export default function Waveform({ className = "", bars = BARS, animated = true }) {
  return (
    <div className={`flex items-end gap-[3px] ${className}`} aria-hidden="true">
      {bars.map((height, index) => (
        <span
          key={index}
          className={animated ? "eq-bar rounded-full bg-current" : "rounded-full bg-current"}
          style={{
            height: `${Math.round(height * 100)}%`,
            width: "3px",
            animationDelay: `${(index % 7) * 0.13}s`,
            animationDuration: `${1.6 + (index % 4) * 0.22}s`,
          }}
        />
      ))}
    </div>
  );
}