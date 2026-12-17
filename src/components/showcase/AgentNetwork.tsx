"use client";

/**
 * Hero illustration. Every dot is an agent. Moving over or touching one breaks
 * it; the sentinel ring closes in on it, then it is repaired.
 */

import { useEffect, useRef, useState } from "react";

const FAULTS = ["timeout", "tool crash", "invalid JSON", "model unavailable"];
const FOUND = 450; // ms after breaking: the ring appears
const FIXED = 1500; // ms after breaking: repaired
const CALM = 2600; // ms after breaking: back to normal

interface Node { x: number; y: number; phase: number; brokenAt: number; counted: boolean; fault: string }

export function AgentNetwork() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [broken, setBroken] = useState(0);
  const [repaired, setRepaired] = useState(0);

  useEffect(() => {
    const canvas = ref.current!;
    const area = canvas.parentElement!;
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let nodes: Node[] = [];
    let links: [Node, Node][] = [];
    let w = 0, h = 0, frame = 0, lastTouch = 0, visible = true;

    function layout() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = area.clientWidth;
      h = area.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Beside the text on wide screens, below it on narrow ones.
      const wide = w > 900;
      const [left, top] = wide ? [w * 0.52, 100] : [24, h - 300];
      const [right, bottom] = wide ? [w - 40, h - 70] : [w - 24, h - 70];
      const gap = wide ? 92 : 68;
      nodes = [];
      let i = 0;
      for (let y = top; y <= bottom; y += gap) {
        for (let x = left; x <= right; x += gap) {
          i++;
          nodes.push({
            x: x + Math.sin(i * 12.9) * gap * 0.3,
            y: y + Math.cos(i * 7.3) * gap * 0.3,
            phase: i * 1.7,
            brokenAt: -Infinity,
            counted: true,
            fault: FAULTS[i % FAULTS.length],
          });
        }
      }
      links = nodes.flatMap((a, n) =>
        nodes
          .slice(n + 1)
          .filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < gap * 1.25)
          .map((b): [Node, Node] => [a, b])
      );
    }

    function breakNode(n: Node, now: number) {
      if (now - n.brokenAt < CALM) return;
      n.brokenAt = now;
      n.counted = false;
      setBroken((c) => c + 1);
    }

    function draw(now: number) {
      ctx.clearRect(0, 0, w, h);
      const down = (n: Node) => now - n.brokenAt < FIXED;

      links.forEach(([a, b], i) => {
        const cut = down(a) || down(b);
        ctx.strokeStyle = cut ? "rgba(255,122,92,0.45)" : "rgba(140,190,188,0.22)";
        ctx.setLineDash(cut ? [3, 6] : []);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (!cut && i % 4 === 0) {
          const t = (now / 2600 + i * 0.37) % 1; // work passing between agents
          ctx.fillStyle = "rgba(190,225,220,0.8)";
          ctx.beginPath();
          ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.8, 0, 7);
          ctx.fill();
        }
      });
      ctx.setLineDash([]);

      let latest: Node | null = null;
      for (const n of nodes) {
        const age = now - n.brokenAt;
        if (age >= FIXED && !n.counted) {
          n.counted = true;
          setRepaired((c) => c + 1);
        }
        const shake = age < FOUND ? Math.sin(age / 18) * 3 : 0;
        ctx.fillStyle = age < FIXED ? "#ff7a5c" : age < CALM ? "#6fe0a5" : "#8dbcba";
        ctx.beginPath();
        ctx.arc(n.x + shake, n.y, age < CALM ? 9 : 6 + Math.sin(now / 900 + n.phase), 0, 7);
        ctx.fill();
        if (age > FOUND && age < FIXED) {
          const t = (age - FOUND) / (FIXED - FOUND);
          ctx.strokeStyle = "#ffc857";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 44 - 28 * t, t * 7, t * 7 + 4.6);
          ctx.stroke();
          ctx.lineWidth = 1;
        } else if (age >= FIXED && age < CALM) {
          const t = (age - FIXED) / (CALM - FIXED);
          ctx.strokeStyle = `rgba(111,224,165,${1 - t})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 10 + 34 * t, 0, 7);
          ctx.stroke();
        }
        if (age < CALM && (!latest || n.brokenAt > latest.brokenAt)) latest = n;
      }

      if (latest) {
        const fixed = now - latest.brokenAt >= FIXED;
        const label = fixed ? "repaired" : latest.fault;
        ctx.font = `500 14px ${getComputedStyle(area).fontFamily}`;
        const width = ctx.measureText(label).width + 20;
        const x = Math.min(latest.x + 18, w - width - 8);
        ctx.fillStyle = "#0b2429";
        ctx.strokeStyle = fixed ? "#6fe0a5" : "#ff7a5c";
        ctx.beginPath();
        ctx.roundRect(x, latest.y - 42, width, 28, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#eaf3f1";
        ctx.fillText(label, x + 10, latest.y - 23);
      }
    }

    function loop(now: number) {
      // Left alone, the network still shows what it does.
      if (now - lastTouch > 3200 && nodes.length) {
        lastTouch = now;
        breakNode(nodes[Math.floor(Math.random() * nodes.length)], now);
      }
      draw(now);
      if (visible) frame = requestAnimationFrame(loop);
    }

    function touch(e: PointerEvent) {
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      const hit = nodes.find((n) => Math.hypot(n.x - x, n.y - y) < 26);
      if (!hit) return;
      lastTouch = performance.now();
      breakNode(hit, lastTouch);
    }

    layout();
    const resize = new ResizeObserver(() => { layout(); if (still) draw(CALM); });
    resize.observe(area);
    if (still) {
      draw(CALM);
      return () => resize.disconnect();
    }

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    area.addEventListener("pointermove", touch);
    area.addEventListener("pointerdown", touch);
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      area.removeEventListener("pointermove", touch);
      area.removeEventListener("pointerdown", touch);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="network" aria-hidden />
      <p className="network-note">
        Move over an agent, or touch it, to break it.
        <span><b>{broken}</b> broken</span>
        <span><b>{repaired}</b> repaired</span>
      </p>
    </>
  );
}
