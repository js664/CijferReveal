// Adapted from beui.dev/components/motion/tabs for Shadow DOM compatibility.
import { cancelFrame, frame, motion, MotionConfig, useReducedMotion, useSpring, type MotionValue, type Transition } from 'motion/react';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { EASE_OUT, SPRING_SWAP } from './ease';
import { selectSound } from './sounds';

type Variant = 'pill' | 'underline' | 'segment';
type IconDisplay = 'always' | 'selected';
type Track = Record<'x' | 'y' | 'width' | 'height', MotionValue<number>>;

type Ctx = {
  value: string;
  setValue: (v: string) => void;
  layoutId: string;
  variant: Variant;
  icons: IconDisplay;
  track: Track;
  placed: boolean;
  setPlaced: (placed: boolean) => void;
  tabStop: string | null;
  registerTab: (value: string, disabled: boolean) => void;
  unregisterTab: (value: string) => void;
  panels: ReadonlySet<string>;
  registerPanel: (value: string) => void;
  unregisterPanel: (value: string) => void;
  tabId: (value: string) => string;
  panelId: (value: string) => string;
};

const TabsCtx = createContext<Ctx | null>(null);
const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

function useTabs() {
  const ctx = useContext(TabsCtx);
  if (!ctx) throw new Error('Tabs.* must be used inside <Tabs>');
  return ctx;
}

const transition: Transition = {
  type: 'spring',
  stiffness: 245,
  damping: 36,
  mass: 1.2,
};

const ICON_GAP = 6;

export function Tabs<T extends string = string>({
  defaultValue,
  value,
  onValueChange,
  variant = 'pill',
  icons = 'always',
  sound = false,
  soundVolume = 0.7,
  children,
  className,
}: {
  defaultValue?: T;
  value?: T;
  onValueChange?: (v: T) => void;
  variant?: Variant;
  icons?: IconDisplay;
  sound?: boolean;
  soundVolume?: number;
  children: ReactNode;
  className?: string;
}) {
  const [internal, setInternal] = useState<string>(defaultValue ?? '');
  const layoutId = useId();
  const reduce = useReducedMotion();
  const controlled = value !== undefined;
  const current = controlled ? value : internal;

  const setValue = useCallback(
    (v: string) => {
      if (v !== current && sound) selectSound.play({ volume: soundVolume });
      if (!controlled) setInternal(v);
      onValueChange?.(v as T);
    },
    [controlled, onValueChange, current, sound, soundVolume],
  );

  const x = useSpring(0, transition);
  const y = useSpring(0, transition);
  const width = useSpring(0, transition);
  const height = useSpring(0, transition);
  const track = useMemo(() => ({ x, y, width, height }), [x, y, width, height]);
  const [placed, setPlaced] = useState(false);
  const [tabs, setTabs] = useState<Map<string, boolean>>(new Map());
  const registerTab = useCallback((tab: string, disabled: boolean) => {
    setTabs((map) => (map.get(tab) === disabled ? map : new Map(map).set(tab, disabled)));
  }, []);
  const unregisterTab = useCallback((tab: string) => {
    setTabs((map) => {
      if (!map.has(tab)) return map;
      const next = new Map(map);
      next.delete(tab);
      return next;
    });
  }, []);
  const [panels, setPanels] = useState<ReadonlySet<string>>(new Set());
  const registerPanel = useCallback((panel: string) => {
    setPanels((set) => (set.has(panel) ? set : new Set(set).add(panel)));
  }, []);
  const unregisterPanel = useCallback((panel: string) => {
    setPanels((set) => {
      if (!set.has(panel)) return set;
      const next = new Set(set);
      next.delete(panel);
      return next;
    });
  }, []);

  let tabStop: string | null = null;
  if (tabs.size > 0) {
    const enabled = Array.from(tabs).filter(([, disabled]) => !disabled);
    tabStop = enabled.some(([tab]) => tab === current) ? current : (enabled[0]?.[0] ?? '');
  }

  const baseId = useId();
  const tabId = useCallback((tab: string) => `${baseId}-tab-${tab.replace(/[^\w-]/g, '_')}`, [baseId]);
  const panelId = useCallback((tab: string) => `${baseId}-panel-${tab.replace(/[^\w-]/g, '_')}`, [baseId]);

  const contextValue = useMemo(
    () => ({
      value: current,
      setValue,
      layoutId,
      variant,
      icons,
      track,
      placed,
      setPlaced,
      tabStop,
      registerTab,
      unregisterTab,
      panels,
      registerPanel,
      unregisterPanel,
      tabId,
      panelId,
    }),
    [current, icons, layoutId, setValue, variant, track, placed, tabStop, registerTab, unregisterTab, panels, registerPanel, unregisterPanel, tabId, panelId],
  );

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : transition}>
      <TabsCtx.Provider value={contextValue}>
        <motion.div layoutRoot className={cn('beui-tabs', className)}>
          {children}
        </motion.div>
      </TabsCtx.Provider>
    </MotionConfig>
  );
}

export function TabsList({
  children,
  className,
  onKeyDown,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const { variant, value, icons, track, placed, setPlaced } = useTabs();
  const reduce = useReducedMotion();
  const tracked = icons === 'selected' && variant !== 'underline';
  const listRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!tracked) return;
    const list = listRef.current;
    if (!list) return;
    void children;
    const place = () => {
      const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
      const target = tabs.find((tab) => tab.dataset.tabsValue === value)?.parentElement;
      if (!target) return;
      const iconEls = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"] > [data-tabs-icon]'));
      const saved = iconEls.map((icon) => [icon.style.width, icon.style.marginRight]);
      for (const icon of iconEls) {
        const open = icon.parentElement?.parentElement === target;
        icon.style.width = open ? 'auto' : '0px';
        icon.style.marginRight = open ? `${ICON_GAP}px` : '0px';
      }
      const box = {
        x: target.offsetLeft,
        y: target.offsetTop,
        width: target.getBoundingClientRect().width,
        height: target.offsetHeight,
      };
      iconEls.forEach((icon, index) => {
        [icon.style.width, icon.style.marginRight] = saved[index];
      });
      const instant = Boolean(reduce) || track.width.get() === 0;
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        if (instant) track[key].jump(box[key]);
        else track[key].set(box[key]);
      }
      if (box.width > 0) setPlaced(true);
    };
    place();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    for (const tab of list.querySelectorAll('[role="tab"]')) if (tab.parentElement) observer?.observe(tab.parentElement);
    return () => observer?.disconnect();
  }, [tracked, value, children, reduce, track, setPlaced]);

  useLayoutEffect(() => {
    if (variant === 'underline') return;
    const list = listRef.current;
    if (!list) return;
    void children;
    void placed;
    const labels = Array.from(list.querySelectorAll<HTMLElement>('[data-tabs-label]'));
    const indicator = list.querySelector<HTMLElement>('[data-tabs-indicator]');
    const target = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!indicator || !target || target.dataset.tabsValue !== value) {
      for (const label of labels) label.style.clipPath = 'inset(0 100% 0 0)';
      return;
    }
    let frames = 0;
    let stillFrames = 0;
    let previous: { left: number; right: number } | undefined;
    const syncClips = () => {
      const pill = (reduce ? target : indicator).getBoundingClientRect();
      const clips = labels.map((label) => {
        const bounds = label.getBoundingClientRect();
        const left = Math.max(0, Math.min(bounds.width, pill.left - bounds.left));
        const right = Math.max(0, Math.min(bounds.width, bounds.right - pill.right));
        return left + right >= bounds.width ? 'inset(0 100% 0 0)' : `inset(0 ${right}px 0 ${left}px)`;
      });
      labels.forEach((label, index) => {
        if (label.style.clipPath !== clips[index]) label.style.clipPath = clips[index];
      });
      frames += 1;
      stillFrames = previous && Math.abs(pill.left - previous.left) < 0.01 && Math.abs(pill.right - previous.right) < 0.01 ? stillFrames + 1 : 0;
      previous = { left: pill.left, right: pill.right };
      if (reduce || (frames > 2 && stillFrames >= 2)) cancelFrame(syncClips);
    };
    frame.postRender(syncClips, true);
    const resync = () => {
      frames = 0;
      stillFrames = 0;
      previous = undefined;
      cancelFrame(syncClips);
      frame.postRender(syncClips, true);
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resync) : null;
    observer?.observe(list);
    return () => {
      observer?.disconnect();
      cancelFrame(syncClips);
    };
  }, [value, children, variant, reduce, placed]);

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const list = listRef.current;
    if (!list || !(event.target instanceof HTMLElement)) return;
    const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]')).filter(
      (tab) => !tab.disabled && tab.closest('[role="tablist"]') === list,
    );
    const at = tabs.indexOf(event.target as HTMLButtonElement);
    if (at < 0) return;
    const next =
      event.key === 'ArrowRight'
        ? tabs[(at + 1) % tabs.length]
        : event.key === 'ArrowLeft'
          ? tabs[(at - 1 + tabs.length) % tabs.length]
          : event.key === 'Home'
            ? tabs[0]
            : event.key === 'End'
              ? tabs[tabs.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  };

  return (
    <div
      {...props}
      ref={listRef}
      role="tablist"
      onKeyDown={onListKeyDown}
      className={cn('beui-tabs-list', `beui-tabs-${variant}`, tracked && 'beui-tabs-tracked', className)}
    >
      {children}
    </div>
  );
}

function TriggerIcon({ icon, active }: { icon: ReactNode; active: boolean }) {
  const { icons } = useTabs();
  const reduce = useReducedMotion();
  if (icons === 'always') {
    return (
      <span aria-hidden="true" className="beui-tab-icon">
        {icon}
      </span>
    );
  }
  return (
    <motion.span
      aria-hidden="true"
      data-tabs-icon=""
      initial={false}
      animate={{
        width: active ? 'auto' : 0,
        marginRight: active ? ICON_GAP : 0,
        opacity: active ? 1 : 0,
        scale: active ? 1 : 0.6,
      }}
      transition={reduce ? { duration: 0 } : SPRING_SWAP}
      className="beui-tab-icon-dynamic"
    >
      {icon}
    </motion.span>
  );
}

export function TabsTrigger({
  value,
  icon,
  children,
  className,
  indicatorClassName,
  onClick,
  ...props
}: {
  value: string;
  icon?: ReactNode;
  indicatorClassName?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'>) {
  const {
    value: current,
    setValue,
    layoutId,
    variant,
    icons,
    track,
    placed,
    tabStop,
    registerTab,
    unregisterTab,
    panels,
    tabId,
    panelId,
  } = useTabs();
  const active = current === value;
  const disabled = Boolean(props.disabled);

  useLayoutEffect(() => {
    registerTab(value, disabled);
  }, [registerTab, value, disabled]);
  useLayoutEffect(() => () => unregisterTab(value), [unregisterTab, value]);

  const a11y = {
    id: tabId(value),
    'aria-controls': panels.has(value) ? panelId(value) : undefined,
    tabIndex: !disabled && (tabStop === null || tabStop === value) ? 0 : -1,
  };

  const content = icon ? (
    <>
      <TriggerIcon icon={icon} active={active} />
      {children}
    </>
  ) : (
    children
  );

  const [initialClip] = useState(() => (active ? 'inset(0)' : 'inset(0 100% 0 0)'));

  if (variant === 'underline') {
    return (
      <button
        {...a11y}
        {...props}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setValue(value);
        }}
        className={cn('beui-tab-underline', active && 'is-active', className)}
      >
        {content}
        {active ? (
          <motion.span layoutId={layoutId} layout className={cn('beui-tab-underline-bar', indicatorClassName)} />
        ) : null}
      </button>
    );
  }

  const tracked = icons === 'selected' && placed;

  return (
    <div className={cn('beui-tab-slot', !tracked && 'is-relative')}>
      {active && tracked ? (
        <motion.span
          key="tracked"
          data-tabs-indicator=""
          style={{ ...track, borderRadius: 9999 }}
          className={cn('beui-tab-indicator-tracked', indicatorClassName)}
        />
      ) : active ? (
        <motion.span
          key="layout"
          data-tabs-indicator=""
          layoutId={layoutId}
          layout
          style={{ borderRadius: 9999 }}
          className={cn('beui-tab-indicator', indicatorClassName)}
        />
      ) : null}
      <button
        {...a11y}
        {...props}
        type="button"
        role="tab"
        aria-selected={active}
        data-tabs-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setValue(value);
        }}
        className={cn('beui-tab-trigger', active && 'is-active', className)}
      >
        {content}
        <span data-tabs-label="" aria-hidden="true" inert className="beui-tab-label-active" style={{ clipPath: initialClip }}>
          {content}
        </span>
      </button>
    </div>
  );
}

export function TabsContent({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const { value: current, registerPanel, unregisterPanel, tabId, panelId } = useTabs();
  const reduce = useReducedMotion();
  const active = current === value;

  useLayoutEffect(() => {
    registerPanel(value);
    return () => unregisterPanel(value);
  }, [registerPanel, unregisterPanel, value]);

  const a11y = {
    id: panelId(value),
    role: 'tabpanel',
    'aria-labelledby': tabId(value),
  } as const;

  if (!active) {
    return (
      <div {...a11y} hidden className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      {...a11y}
      tabIndex={0}
      key={value}
      initial={{ opacity: 0, y: reduce ? 0 : 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={cn('beui-tab-panel', className)}
    >
      {children}
    </motion.div>
  );
}
