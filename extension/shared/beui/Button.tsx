// Adapted from beui.dev/components/motion/button/base and button/metallic for Shadow DOM.
import { AnimatePresence, type HTMLMotionProps, motion, useReducedMotion } from 'motion/react';
import {
  forwardRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react';
import { EASE_IN_OUT, EASE_OUT, SPRING_PRESS } from './ease';
import { pressSound } from './sounds';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface BeButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  pressScale?: number;
  ripple?: boolean;
  sound?: boolean;
  soundVolume?: number;
  children?: ReactNode;
}

type Ripple = { id: number; x: number; y: number; size: number };
const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const BeButton = forwardRef<HTMLButtonElement, BeButtonProps>(function BeButton(
  {
    variant = 'primary',
    pressScale = 0.97,
    ripple = false,
    sound = false,
    soundVolume = 0.7,
    className,
    children,
    onPointerDown,
    onClick,
    ...rest
  },
  ref,
) {
  const reduce = useReducedMotion();
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(0);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (event.detail === 0 && sound) pressSound.play({ volume: soundVolume });
      onClick?.(event);
    },
    [sound, soundVolume, onClick],
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      if (sound) pressSound.play({ volume: soundVolume });
      if (ripple && !reduce) {
        const rect = event.currentTarget.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 2;
        const id = nextId.current++;
        setRipples((prev) => [...prev, { id, x: event.clientX - rect.left, y: event.clientY - rect.top, size }]);
      }
      onPointerDown?.(event);
    },
    [ripple, reduce, onPointerDown, sound, soundVolume],
  );

  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={reduce ? undefined : { scale: pressScale }}
      transition={SPRING_PRESS}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={cn('beui-btn', `beui-btn-${variant}`, ripple && 'beui-btn-ripple', className)}
      {...rest}
    >
      {ripple && !reduce ? (
        <span className="beui-btn-ripples" aria-hidden="true">
          <AnimatePresence>
            {ripples.map((r) => (
              <motion.span
                key={r.id}
                className="beui-btn-ripple-circle"
                style={{ left: r.x, top: r.y, width: r.size, height: r.size, x: '-50%', y: '-50%' }}
                initial={{ scale: 0.05, opacity: 0.28 }}
                animate={{ scale: 1, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: EASE_OUT }}
                onAnimationComplete={() => setRipples((prev) => prev.filter((x) => x.id !== r.id))}
              />
            ))}
          </AnimatePresence>
        </span>
      ) : null}
      {children}
    </motion.button>
  );
});

export interface MetallicButtonProps extends Omit<BeButtonProps, 'ripple' | 'variant'> {
  paused?: boolean;
}

const SILVER_DRIFT = {
  duration: 8,
  ease: EASE_IN_OUT,
  repeat: Infinity,
};

const CHROME_SHIMMER = {
  duration: 0.9,
  ease: EASE_OUT,
};

const CHROME_RESET = { duration: 0 };

export const MetallicButton = forwardRef<HTMLButtonElement, MetallicButtonProps>(function MetallicButton(
  { paused = false, className, children, onHoverStart, onHoverEnd, ...rest },
  ref,
) {
  const reduce = useReducedMotion();
  const still = paused || Boolean(reduce);
  const [hovered, setHovered] = useState(false);

  return (
    <BeButton
      ref={ref}
      variant="ghost"
      onHoverStart={(event, info) => {
        setHovered(true);
        onHoverStart?.(event, info);
      }}
      onHoverEnd={(event, info) => {
        setHovered(false);
        onHoverEnd?.(event, info);
      }}
      className={cn('beui-metallic', className)}
      {...rest}
    >
      <motion.span
        aria-hidden="true"
        className="beui-metallic-rim"
        animate={still ? undefined : { x: ['0%', '13%', '0%'] }}
        transition={still ? undefined : SILVER_DRIFT}
      />
      <motion.span
        aria-hidden="true"
        className="beui-metallic-shimmer"
        animate={still ? undefined : { x: hovered ? '310%' : '0%' }}
        transition={still ? undefined : hovered ? CHROME_SHIMMER : CHROME_RESET}
      />
      <span aria-hidden="true" className="beui-metallic-core" />
      <span aria-hidden="true" className="beui-metallic-bevel" />
      <span className="beui-metallic-content">{children}</span>
    </BeButton>
  );
});
