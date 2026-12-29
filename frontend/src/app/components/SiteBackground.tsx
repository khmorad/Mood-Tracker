"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Loaded in the browser only, because Three.js needs a real screen
const Waves = dynamic(() => import("./Waves"), { ssr: false });

// Soft light from above, and the logo's waves in 3D below.
// Browsers without 3D support just get the light.
const SiteBackground: React.FC = () => {
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    try {
      setWebgl(!!document.createElement("canvas").getContext("webgl"));
    } catch {
      setWebgl(false);
    }
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-paper"
    >
      <div
        className="mood-glow"
        style={{
          width: "max(60vw, 460px)",
          height: "max(60vw, 460px)",
          left: "-12%",
          top: "-30%",
          background:
            "radial-gradient(closest-side, rgba(255, 224, 150, 0.55), rgba(255, 224, 150, 0))",
        }}
      />
      <div
        className="mood-glow"
        style={{
          width: "max(64vw, 460px)",
          height: "max(64vw, 460px)",
          left: "50%",
          top: "-34%",
          background:
            "radial-gradient(closest-side, rgba(169, 220, 228, 0.5), rgba(169, 220, 228, 0))",
          animationDelay: "-14s",
        }}
      />
      {webgl && <Waves />}
    </div>
  );
};

export default SiteBackground;
