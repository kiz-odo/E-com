type AnimateAddToCartOptions = {
  sourceElement: HTMLElement;
  itemGlyph?: string;
};

const CART_TARGET_SELECTOR = '[data-cart-target="navbar"]';
const FX_Z_INDEX = "1000";

function removeNode(node: HTMLElement) {
  if (node && node.parentNode) {
    node.parentNode.removeChild(node);
  }
}

function makeFxNode(styles: Record<string, string>): HTMLDivElement {
  const node = document.createElement("div");
  node.setAttribute("aria-hidden", "true");
  Object.assign(node.style, {
    position: "fixed",
    pointerEvents: "none",
    zIndex: FX_Z_INDEX,
    ...styles,
  });
  return node;
}

function createParticle(x: number, y: number, color: string, duration = 600) {
  const size = Math.random() * 8 + 4;
  const particle = makeFxNode({
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    backgroundColor: color,
    borderRadius: "50%",
    boxShadow: `0 0 ${size + 2}px ${color}`,
  });
  document.body.appendChild(particle);

  const angle = Math.random() * Math.PI * 2;
  const power = Math.random() * 60 + 20;

  const animation = particle.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
      { 
        transform: `translate3d(${Math.cos(angle) * power}px, ${Math.sin(angle) * power + 30}px, 0) scale(0)`, 
        opacity: 0 
      },
    ],
    {
      duration: duration + Math.random() * 200,
      easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      fill: "forwards",
    }
  );

  animation.onfinish = () => removeNode(particle);
}

function fireLaunchBurst(x: number, y: number) {
  const ring = makeFxNode({
    left: `${x - 20}px`,
    top: `${y - 20}px`,
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    border: "2px solid hsl(var(--primary))",
    boxShadow: "0 0 15px hsl(var(--primary))",
  });
  document.body.appendChild(ring);

  const animation = ring.animate(
    [
      { transform: "scale(0.5)", opacity: 1, borderWidth: "4px" },
      { transform: "scale(2.5)", opacity: 0, borderWidth: "0px" },
    ],
    {
      duration: 500,
      easing: "ease-out",
      fill: "forwards",
    }
  );

  animation.onfinish = () => removeNode(ring);

  // Sparkles
  for (let i = 0; i < 10; i++) {
    createParticle(x, y, "hsl(var(--primary))");
  }
}

function fireLandingSpark(x: number, y: number) {
  // Exploding particles
  for (let i = 0; i < 18; i++) {
    createParticle(x, y, "hsl(var(--primary))", 800);
  }

  // Center flash
  const flash = makeFxNode({
    left: `${x - 30}px`,
    top: `${y - 30}px`,
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 60%)",
    mixBlendMode: "screen",
  });
  document.body.appendChild(flash);

  const flashAnim = flash.animate(
    [
      { transform: "scale(0.2)", opacity: 1 },
      { transform: "scale(1.8)", opacity: 0 },
    ],
    { duration: 400, easing: "ease-out" }
  );
  flashAnim.onfinish = () => removeNode(flash);
}

function pulseCartTarget(target: HTMLElement) {
  // A beautiful spring bounce on the cart target
  target.animate(
    [
      { transform: "scale(1)", offset: 0 },
      { transform: "scale(0.85)", offset: 0.15 },
      { transform: "scale(1.2)", offset: 0.4 },
      { transform: "scale(0.95)", offset: 0.65 },
      { transform: "scale(1.05)", offset: 0.85 },
      { transform: "scale(1)", offset: 1 },
    ],
    {
      duration: 650,
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", 
    }
  );
}

export function animateAddToCart({
  sourceElement,
  itemGlyph = "\u{1F6D2}",
}: AnimateAddToCartOptions) {
  if (typeof window === "undefined") return;

  const cartTarget = document.querySelector<HTMLElement>(CART_TARGET_SELECTOR);
  if (!cartTarget) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    pulseCartTarget(cartTarget);
    return;
  }

  const sourceRect = sourceElement.getBoundingClientRect();
  const targetRect = cartTarget.getBoundingClientRect();
  if (sourceRect.width === 0 || targetRect.width === 0) return;

  const sourceX = sourceRect.left + sourceRect.width / 2;
  const sourceY = sourceRect.top + sourceRect.height / 2;
  const targetX = targetRect.left + targetRect.width / 2;
  const targetY = targetRect.top + targetRect.height / 2;

  const deltaX = targetX - sourceX;
  const deltaY = targetY - sourceY;

  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  const arcLift = Math.max(120, distance * 0.4); // Noticeable arc height
  const duration = Math.max(700, Math.min(1000, distance * 0.7)); // Dynamic timing

  // The main 3D flying chip
  const flyingChip = makeFxNode({
    left: `${sourceX - 22}px`,
    top: `${sourceY - 22}px`,
    width: "44px",
    height: "44px",
    borderRadius: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "26px",
    background: "rgba(255, 255, 255, 0.9)",
    backdropFilter: "blur(6px)",
    border: "2px solid hsl(var(--primary))",
    boxShadow: "0 10px 25px rgba(0,0,0,0.15), 0 0 15px hsl(var(--primary))",
    willChange: "transform, opacity",
    transformOrigin: "center center",
  });
  
  flyingChip.textContent = itemGlyph;

  // A trail ghost element to give speed lines feel
  const ghostTrail = makeFxNode({
    left: `${sourceX - 16}px`,
    top: `${sourceY - 16}px`,
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    background: "hsl(var(--primary))",
    filter: "blur(5px)",
    opacity: "0.5",
    willChange: "transform, opacity",
  });

  fireLaunchBurst(sourceX, sourceY);
  document.body.appendChild(ghostTrail);
  document.body.appendChild(flyingChip);

  if (typeof flyingChip.animate !== "function") {
    removeNode(flyingChip);
    removeNode(ghostTrail);
    pulseCartTarget(cartTarget);
    return;
  }

  // Quick ghost animation loosely following the item
  const ghostAnim = ghostTrail.animate([
    { transform: "translate3d(0, 0, 0) scale(1)", opacity: 0.6 },
    { transform: `translate3d(${deltaX * 0.6}px, ${deltaY * 0.6 - arcLift * 0.7}px, 0) scale(1.6)`, opacity: 0.2 },
    { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0)`, opacity: 0 }
  ], {
    duration: duration,
    easing: "cubic-bezier(0.2, 0.8, 0.25, 1)",
    fill: "forwards",
  });

  // Calculate high-res keyframes for a perfect parabolic curve and 3D spins
  const frames = [];
  const steps = 30; // 30 keyframes for smooth interpolation
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    
    // Cubic ease-out gives an explosive start that smoothly arrives, very natural for UI physics!
    const easeT = 1 - Math.pow(1 - t, 3); 
    
    const currentX = deltaX * easeT;
    const arcOffset = Math.sin(easeT * Math.PI) * arcLift;
    const currentY = deltaY * easeT - arcOffset;
    
    // Spins! It tumbles nicely based on total time, creating a 3D effect
    const rotate = t * 540; 
    const rotate3d = `rotate3d(1, 0.8, 0.2, ${rotate}deg)`;
    
    // Scales: Inflate fast, hold size, shrink fast at the end
    let scale = 1;
    if (t < 0.1) scale = 1 + t * 4; 
    else if (t > 0.85) scale = 1.4 - (t - 0.85) * 9.3; 
    else scale = 1.4; 

    const opacity = t > 0.9 ? 1 - (t - 0.9) * 10 : 1;

    frames.push({
      transform: `translate3d(${currentX}px, ${currentY}px, 0) scale(${Math.max(0, scale)}) ${rotate3d}`,
      opacity: Math.max(0, opacity),
      offset: t
    });
  }

  const flyAnimation = flyingChip.animate(frames, {
    duration: duration,
    easing: "linear", // easing is baked inside the custom keyframes (easeT)
    fill: "forwards"
  });

  flyAnimation.onfinish = () => {
    removeNode(flyingChip);
    removeNode(ghostTrail);
    fireLandingSpark(targetX, targetY);
    pulseCartTarget(cartTarget);
  };

  flyAnimation.oncancel = () => {
    removeNode(flyingChip);
    removeNode(ghostTrail);
  };
  
  ghostAnim.onfinish = () => removeNode(ghostTrail);
}
