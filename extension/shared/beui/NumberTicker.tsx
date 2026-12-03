// Adapted from beui.dev/components/motion/number/ticker for Shadow DOM and exact result strings.
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { EASE_OUT } from './ease';

export interface NumberTickerProps {
  /** Exact text (e.g. "8,9", "10", "6,75") or formatted number to roll into view. */
  text: string;
  duration?: number;
  stagger?: number;
  blur?: boolean;
  reduced?: boolean;
  className?: string;
}

const DIGIT_HEIGHT_EM = 1.1;
const DIGITS = Array.from({ length: 10 }, (_, n) => n);

export function NumberTicker({
  text,
  duration = 0.85,
  stagger = 0.06,
  blur = true,
  reduced = false,
  className,
}: NumberTickerProps) {
  const prefersReduced = useReducedMotion();
  const isReduced = reduced || Boolean(prefersReduced);

  const glyphs = useMemo(() => {
    const chars = text.split('');
    return chars.map((char, i) => ({ char, id: `g-${chars.length - 1 - i}` }));
  }, [text]);

  return (
    <span className={`beui-ticker${className ? ` ${className}` : ''}`}>
      <span className="po-visually-hidden">{text}</span>
      <span aria-hidden="true" className="beui-ticker-visual">
        {glyphs.map(({ char, id }, i) => {
          if (!/\d/.test(char)) {
            return (
              <span key={id} className="beui-ticker-sep">
                {char}
              </span>
            );
          }
          return (
            <Digit
              key={id}
              digit={Number(char)}
              delay={i * stagger}
              duration={duration}
              blur={blur}
              reduced={isReduced}
            />
          );
        })}
      </span>
    </span>
  );
}

function Digit({
  digit,
  delay,
  duration,
  blur,
  reduced,
}: {
  digit: number;
  delay: number;
  duration: number;
  blur: boolean;
  reduced: boolean;
}) {
  const target = `translate3d(0, ${-digit * DIGIT_HEIGHT_EM}em, 0)`;
  const motionBlur = !reduced && blur && digit > 0;

  return (
    <span
      className="beui-ticker-slot"
      style={{ height: `${DIGIT_HEIGHT_EM}em`, lineHeight: `${DIGIT_HEIGHT_EM}em` }}
    >
      <span className="beui-ticker-measure">{digit}</span>
      <motion.span
        initial={reduced ? false : { transform: 'translate3d(0, 0em, 0)', filter: 'blur(0px)' }}
        animate={{ transform: target, ...(motionBlur ? { filter: ['blur(0px)', 'blur(5px)', 'blur(0px)'] } : {}) }}
        transition={reduced ? { duration: 0 } : {
          transform: { duration, delay, ease: EASE_OUT },
          filter: { duration: duration * .64, delay, times: [0, .24, 1], ease: EASE_OUT },
        }}
        className="beui-ticker-col"
      >
        {DIGITS.map((n) => (
          <span key={n} className="beui-ticker-digit" style={{ height: `${DIGIT_HEIGHT_EM}em` }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
