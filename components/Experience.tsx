"use client";

import { useEffect, useRef, useState } from "react";
import { createScene, type SceneHandle } from "@/lib/scene";
import LeadForm from "./LeadForm";
import styles from "./Experience.module.css";

/* Phase timeline — mirrors the Blender WINDOWS / 620-frame bake (normalized) */
const PHASES = [
  { n: "01", name: "Groundwork", a: 0.0 },
  { n: "02", name: "Structure", a: 0.081 },
  { n: "03", name: "Partitions", a: 0.242 },
  { n: "04", name: "Openings", a: 0.387 },
  { n: "05", name: "Systems", a: 0.516 },
  { n: "06", name: "Furniture", a: 0.677 },
  { n: "07", name: "Finish", a: 0.823 },
  { n: "08", name: "Assess", a: 0.93 }, // editorial phase — inspection pins
];

/* Inspection pins — GC QA checkpoints on the finished unit.
   Anchors are three.js world coords (converted from Blender: x, z, -y). */
const PINS: Array<{
  n: string;
  label: string;
  pos: [number, number, number];
  at: number;
}> = [
  { n: "01", label: "Framing plumb & square", pos: [10.35, 1.5, 5.3], at: 0.86 },
  { n: "02", label: "Envelope sealed & flashed", pos: [11.7, 1.6, 0.8], at: 0.878 },
  { n: "03", label: "MEP · GFCI tested", pos: [11.7, 1.15, 1.1], at: 0.896 },
  { n: "04", label: "Flooring within tolerance", pos: [9.3, 0.06, 3.2], at: 0.914 },
  { n: "05", label: "Final inspection passed", pos: [8.4, 0.95, 1.3], at: 0.932 },
];

function phaseIndex(p: number): number {
  if (p >= PHASES[7].a) return 7;
  let idx = 0;
  for (let k = 0; k < 7; k++) if (p >= PHASES[k].a) idx = k;
  return idx;
}

declare global {
  interface Window {
    __ba?: {
      set: (p: number) => void;
      get: () => number;
      pos: () => [number, number, number];
      rot: () => [number, number, number, number];
      dur: () => number;
    };
  }
}

export default function Experience() {
  const stageRef = useRef<HTMLDivElement>(null);
  const pbarRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pinRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [load, setLoad] = useState<number | "error" | null>(0);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const canvas = document.createElement("canvas");
    stage.appendChild(canvas);
    const engine: SceneHandle = createScene(canvas);

    engine.onProgressLoad((f) => setLoad(f < 0 ? "error" : f));
    engine.onReady(() => setLoad(null));

    let raf = 0;
    let current = 0;
    let target = 0;
    let lastPi = -2;
    let lastT = performance.now();

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const applyHud = (p: number) => {
      if (pbarRef.current) pbarRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      introRef.current?.classList.toggle(styles.cardShow, p < 0.045);
      outroRef.current?.classList.toggle(styles.cardShow, p > 0.965);

      const pi = phaseIndex(p);
      if (pi !== lastPi) {
        lastPi = pi;
        if (numRef.current) numRef.current.textContent = PHASES[pi].n;
        if (nameRef.current) nameRef.current.textContent = PHASES[pi].name;
        chipRefs.current.forEach((c, i) => {
          if (!c) return;
          c.classList.toggle(styles.chipOn, i === pi);
          c.classList.toggle(styles.chipDone, i < pi);
        });
      }

      PINS.forEach((pin, i) => {
        const el = pinRefs.current[i];
        if (!el) return;
        const visible = p >= pin.at;
        el.classList.toggle(styles.pinShow, visible);
        if (visible) {
          const { x, y, onScreen } = engine.project(pin.pos);
          if (onScreen) {
            el.classList.toggle(styles.pinFlip, x > window.innerWidth - 280);
            el.style.transform = `translate3d(${Math.round(x - 15)}px, ${Math.round(y - 15)}px, 0)`;
            el.style.visibility = "visible";
          } else {
            el.style.visibility = "hidden";
          }
        }
      });
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      // frame-rate-independent smoothing (prevents judder/shake at variable FPS)
      const dt = Math.min(0.1, (t - lastT) / 1000);
      lastT = t;
      current += (target - current) * (1 - Math.exp(-dt * 5.5));
      engine.setProgress(current);
      applyHud(current);
    };
    raf = requestAnimationFrame(loop);

    /* deterministic scrub hook (tests, deep links, demos) */
    window.__ba = {
      set(p) {
        current = target = p;
        engine.setProgress(p);
        applyHud(p);
      },
      get: () => current,
      pos: engine.cameraPos,
      rot: engine.cameraRot,
      dur: engine.duration,
    };

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      engine.dispose();
      canvas.remove();
      delete window.__ba;
    };
  }, []);

  const loading = load !== null;
  const pct = typeof load === "number" ? Math.round(load * 100) : 0;

  return (
    <>
      <div className={styles.scrollSpace} />

      <div className={styles.stage} ref={stageRef} />

      <div className={styles.pbar} ref={pbarRef} />

      <header className={styles.header}>
        <div className={styles.brand}>
          Build <span>&</span> Assess
        </div>
        <div className={styles.phaseHud}>
          <span className={styles.num} ref={numRef}>
            01
          </span>
          <span className={styles.nm} ref={nameRef}>
            Groundwork
          </span>
        </div>
      </header>

      <i className={`${styles.tick} ${styles.tickTl}`} />
      <i className={`${styles.tick} ${styles.tickTr}`} />
      <i className={`${styles.tick} ${styles.tickBl}`} />
      <i className={`${styles.tick} ${styles.tickBr}`} />

      <div className={styles.phases}>
        {PHASES.map((p, i) => (
          <div
            key={p.n}
            className={styles.chip}
            ref={(el) => {
              chipRefs.current[i] = el;
            }}
          >
            {p.n} <span>{p.name}</span>
          </div>
        ))}
      </div>

      {/* inspection pins */}
      {PINS.map((pin, i) => (
        <div
          key={pin.n}
          className={styles.pin}
          ref={(el) => {
            pinRefs.current[i] = el;
          }}
        >
          <div className={styles.pinDot}>{pin.n}</div>
          <div className={styles.pinLabel}>
            <b>✓</b>
            {pin.label}
          </div>
        </div>
      ))}

      {/* intro */}
      <div className={`${styles.card} ${styles.intro}`} ref={introRef}>
        <h1>
          Every unit
          <br />
          starts as a
          <br />
          <em>plan.</em>
        </h1>
        <p>
          Unit 1 — apartment interior, assembled the way we build: ground-up, phase by phase,
          inspected at every stage.
        </p>
        <div className={styles.hint}>Scroll to break ground</div>
      </div>

      {/* outro / lead capture */}
      <div className={`${styles.card} ${styles.outro}`} ref={outroRef}>
        <div className={styles.outroInner}>
          <div className={styles.outroLeft}>
            <h2>
              Unit 1 —
              <br />
              <em>complete.</em>
            </h2>
            <div className={styles.stats}>
              <div>
                <b>7</b>phases
              </div>
              <div>
                <b>117</b>assemblies
              </div>
              <div>
                <b>1</b>standard held
              </div>
            </div>
            <div className={styles.credit}>
              Model “Unit 1 – Apartment” by baldoVReal ·{" "}
              <a href="https://sketchfab.com/3d-models/unit-1-apartment-7b1bda4da5f84315bad62605b4b26b90">
                CC BY 4.0 via Sketchfab
              </a>
            </div>
          </div>
          <LeadForm />
        </div>
      </div>

      {/* loader */}
      <div className={`${styles.loader} ${loading ? "" : styles.loaderHide}`}>
        <div className={styles.t}>Build & Assess</div>
        <div className={styles.track}>
          <div className={styles.fill} style={{ width: `${pct}%` }} />
        </div>
        <div className={styles.pct}>
          {load === "error"
            ? "Failed to load the site survey."
            : `Loading site survey… ${pct}%`}
        </div>
      </div>
    </>
  );
}
