import confetti from 'canvas-confetti';

export function firePastelConfetti() {
  const colors = ['#f4a7c1', '#c7b2f0', '#9ad4f5', '#9ee2c8', '#f9c5a2', '#f7df85'];
  confetti({
    particleCount: 70,
    spread: 75,
    origin: { y: 0.62 },
    colors,
    scalar: 0.95,
    ticks: 220,
    gravity: 0.85,
  });
  setTimeout(() => {
    confetti({
      particleCount: 40,
      angle: 60,
      spread: 55,
      origin: { x: 0.15, y: 0.65 },
      colors,
      ticks: 180,
    });
    confetti({
      particleCount: 40,
      angle: 120,
      spread: 55,
      origin: { x: 0.85, y: 0.65 },
      colors,
      ticks: 180,
    });
  }, 160);
}
