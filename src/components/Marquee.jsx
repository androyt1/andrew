export default function Marquee({ items, reverse = false, speed = 38, className = '' }) {
  return (
    <div className={`marquee ${className}`} aria-hidden="true">
      <div
        className={`marquee-track ${reverse ? 'is-reverse' : ''}`}
        style={{ animationDuration: `${speed}s` }}
      >
        {[0, 1].map((group) => (
          <div className="marquee-group" key={group}>
            {items.map((item, i) => (
              <span className="marquee-item" key={`${group}-${i}`}>
                <span className="marquee-star">✦</span>
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
