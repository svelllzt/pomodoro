const PomodoroParticles = (() => {
  const PALETTES = {
    work: ["#FF6B6B", "#FECA57", "#FF8E53", "#FFFFFE", "#E17055"],
    short: ["#00D2D3", "#48DBFB", "#54A0FF", "#1DD1A1", "#FFFFFE"],
    long: ["#6C5CE7", "#A29BFE", "#74B9FF", "#00CEC9", "#DFE6E9"],
  };

  const SIZES = {
    large: 55,
    medium: 30,
    small: 15,
  };

  function spawn(layer, mode, size = "large") {
    if (!layer) return;

    const colors = PALETTES[mode] || PALETTES.work;
    const count = SIZES[size] || SIZES.large;
    const durationMs = 2000;
    const maxLife = 120;

    for (let i = 0; i < count; i += 1) {
      const el = document.createElement("div");
      el.className = "particle";

      const px = 4 + Math.random() * 6;
      const isSquare = Math.random() > 0.5;
      const color = colors[Math.floor(Math.random() * colors.length)];

      el.style.width = `${px}px`;
      el.style.height = `${px}px`;
      el.style.background = color;
      el.style.borderRadius = isSquare ? "2px" : "50%";
      el.style.boxShadow = `0 0 ${4 + Math.random() * 6}px ${color}`;

      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      let vx = Math.cos(angle) * speed;
      let vy = Math.sin(angle) * speed - (size === "large" ? 4 : 2);
      let x = 0;
      let y = 0;
      let life = 0;

      layer.appendChild(el);

      const step = () => {
        life += 1;
        vy += 0.16;
        vx *= 0.985;
        vy *= 0.985;
        x += vx;
        y += vy;

        const opacity = Math.max(0, 1 - life / maxLife);
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.opacity = String(opacity);

        if (life < maxLife) {
          requestAnimationFrame(step);
        } else {
          el.remove();
        }
      };

      requestAnimationFrame(step);
      setTimeout(() => el.remove(), durationMs);
    }
  }

  return { spawn };
})();
