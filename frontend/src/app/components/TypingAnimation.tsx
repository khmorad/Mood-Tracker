import React, { useEffect, useMemo, useRef, useState } from "react";

interface TypingAnimationProps {
  text: string;
  done?: boolean; // false while more text is still arriving
  speed?: number; // ms between words
  onReveal?: () => void; // fires each time more words show
  onComplete?: () => void; // fires once, after the last word
}

// Words fade in one after another. `text` can keep growing while it plays.
const TypingAnimation: React.FC<TypingAnimationProps> = ({
  text,
  done = true,
  speed = 45,
  onReveal,
  onComplete,
}) => {
  const words = useMemo(() => text.match(/\s*\S+/g) ?? [], [text]);
  // The last word may only be half there until the text is done
  const ready = done ? words.length : Math.max(0, words.length - 1);
  const [shown, setShown] = useState(0);
  const callbacks = useRef({ onReveal, onComplete });
  callbacks.current = { onReveal, onComplete };

  useEffect(() => {
    if (shown < ready) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const id = setTimeout(
        // Long replies speed up a little, so nobody waits on the animation
        () => setShown(still ? ready : shown + Math.ceil((ready - shown) / 30)),
        still ? 0 : speed
      );
      return () => clearTimeout(id);
    }
    if (done && ready > 0) {
      const id = setTimeout(() => callbacks.current.onComplete?.(), 450);
      return () => clearTimeout(id);
    }
  }, [shown, ready, done, speed]);

  useEffect(() => {
    if (shown > 0) callbacks.current.onReveal?.();
  }, [shown]);

  return (
    <p className="text-gray-800 whitespace-pre-line min-h-[1.5em]">
      {words.slice(0, shown).map((word, i) => (
        <span key={i} className="word-in">
          {word}
        </span>
      ))}
    </p>
  );
};

export default TypingAnimation;
