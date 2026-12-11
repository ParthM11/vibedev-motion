import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import { motion, useTransform, usePresence, MotionValue } from 'framer-motion';
import { useBody, BodyBox, BodyPhysicsProps } from '../physics/useBody';
import { usePhysics } from '../physics/PhysicsProvider';
import { usePhysicalLayout } from '../hooks/usePhysicalLayout';
import { usePhysicsDrag } from '../hooks/usePhysicsDrag';
import { useVibeScroll } from '../hooks/useVibeScroll';
import { useVibeInView } from '../hooks/useVibeInView';
import { useVibeTheme } from '../context/VibeContext';
import { calcSpringPhysics } from '../utils/spring';
import { stripPhysicsTransformProps, extractMotionTarget } from '../utils/animProps';
import { pxToWorldX, pxToWorldY, PIXELS_PER_UNIT } from '../physics/constants';
import { VibeTransition } from '../types';

/**
 * Elements supported by the 'vibe' motion proxy (HTML + SVG).
 */
const elements = [
  'a', 'article', 'aside', 'audio', 'b', 'base', 'bdi', 'bdo', 'blockquote',
  'body', 'br', 'button', 'canvas', 'caption', 'cite', 'code', 'col',
  'colgroup', 'data', 'datalist', 'dd', 'del', 'details', 'dfn', 'dialog',
  'div', 'dl', 'dt', 'em', 'embed', 'fieldset', 'figcaption', 'figure',
  'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header',
  'hgroup', 'hr', 'html', 'i', 'iframe', 'img', 'input', 'ins', 'kbd',
  'label', 'legend', 'li', 'link', 'main', 'map', 'mark', 'menu', 'meta',
  'meter', 'nav', 'noscript', 'object', 'ol', 'optgroup', 'option',
  'output', 'p', 'param', 'picture', 'pre', 'progress', 'q', 'rp', 'rt',
  'ruby', 's', 'samp', 'script', 'section', 'select', 'small', 'source',
  'span', 'strong', 'style', 'sub', 'summary', 'sup', 'table', 'tbody',
  'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'time', 'title',
  'tr', 'track', 'u', 'ul', 'var', 'video', 'wbr',
  // SVG Elements
  'svg', 'animate', 'animateMotion', 'animateTransform', 'circle', 'clipPath',
  'defs', 'desc', 'ellipse', 'feBlend', 'feColorMatrix', 'feComponentTransfer',
  'feComposite', 'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap',
  'feDistantLight', 'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG',
  'feFuncR', 'feGaussianBlur', 'feImage', 'feMerge', 'feMergeNode', 'feMorphology',
  'feOffset', 'fePointLight', 'feSpecularLighting', 'feSpotLight', 'feTile',
  'feTurbulence', 'filter', 'foreignObject', 'g', 'image', 'line', 'linearGradient',
  'marker', 'mask', 'metadata', 'mpath', 'path', 'pattern', 'polygon', 'polyline',
  'radialGradient', 'rect', 'set', 'stop', 'switch', 'symbol', 'text', 'textPath',
  'tspan', 'use', 'view'
] as const;

const SVG_TAGS = new Set([
  'svg', 'circle', 'ellipse', 'line', 'path', 'polygon', 'polyline', 'rect',
  'g', 'text', 'tspan', 'textPath', 'use', 'image', 'defs', 'clipPath',
  'mask', 'pattern', 'marker', 'linearGradient', 'radialGradient', 'stop',
]);

export interface VibeMotionProps {
  /** Render as a different element. Default 'div'. */
  as?: string;
  /**
   * Enable a Rapier rigid body.
   * - `true` / `'dynamic'` → simulated body (gravity, collisions, drag)
   * - `'fixed'` → static collider others can bounce off
   */
  physics?: boolean | 'dynamic' | 'fixed' | 'kinematicPositionBased' | 'kinematicVelocityBased';
  /** On AnimatePresence exit, eject the body with momentum before unmount. */
  physicsExit?: boolean;
  /** Physics drag: `true`, `'x'`, `'y'`, or a constraints object/ref. */
  drag?: boolean | 'x' | 'y' | { left: number; top: number; right: number; bottom: number } | React.RefObject<HTMLElement | null>;
  /** Cursor-magnetic attraction. `true` enables with defaults, or tune it. */
  gravityUI?: boolean | { strength?: number; range?: number; axis?: 'x' | 'y' | 'both' };
  /** Parallax driven by scroll progress. */
  parallax?: { x?: number; y?: number; rotate?: number } | number;
  /** Layout animation. `'physics'` uses Impulse-FLIP rigid-body motion. */
  layout?: boolean | 'position' | 'physics';
  /** Shared-element id for physical layout hand-offs. */
  layoutId?: string;
  /** Spring/transition params (visualDuration + bounce supported). */
  transition?: VibeTransition;

  /* ---- Rapier body/collider tuning (physics mode only) ---- */
  restitution?: number;
  friction?: number;
  density?: number;
  mass?: number;
  linearDamping?: number;
  angularDamping?: number;
  gravityScale?: number;
  ccd?: boolean;
  canSleep?: boolean;
  lockRotations?: boolean;
  lockTranslations?: boolean;

  children?: React.ReactNode;
  style?: React.CSSProperties;
  [key: string]: any;
}

/**
 * VibeMotion — the universal vibe element.
 *
 * Two render modes:
 *
 * - **motion mode** (no live physics body): behaves exactly like
 *   `motion.<tag>` — layout animations, drag, gestures all work through
 *   Framer Motion. This is also the graceful fallback when no
 *   PhysicsProvider/VibeProvider is mounted.
 *
 * - **physics mode** (body live): the element becomes an absolutely-
 *   positioned rigid body. An in-flow placeholder preserves its layout
 *   slot, Rapier owns x/y/rotate through MotionValues (zero React
 *   re-renders), `animate`/`whileInView` x/y targets become spring-tracked
 *   physics targets, and `drag` becomes pointer-driven force dragging.
 */
export const VibeMotion = React.forwardRef<any, VibeMotionProps>(
  (props, ref) => {
    const {
      children,
      physics,
      as = 'div',
      physicsExit,
      drag,
      dragConstraints,
      dragElastic,
      dragMomentum,
      dragTransition,
      dragListener,
      dragControls,
      layout,
      layoutId,
      layoutScroll,
      layoutRoot,
      whileInView,
      viewport,
      parallax,
      transition,
      animate,
      initial,
      exit,
      variants,
      style: userStyle,
      gravityUI,
      onUpdate: onPhysicsUpdate,
      // Rapier tuning props (consumed, never reach the DOM)
      restitution,
      friction,
      density,
      mass,
      linearDamping,
      angularDamping,
      gravityScale,
      ccd,
      canSleep,
      lockRotations,
      lockTranslations,
      ...rest
    } = props;

    const { vibe: themeVibe, transition: providerTransition } = useVibeTheme();
    const { pixelsPerUnit } = usePhysics();
    const ppu = pixelsPerUnit || PIXELS_PER_UNIT;

    /* ---------- physics resolution ---------- */
    const mergedTransition = transition ?? providerTransition;
    const activePhysics = useMemo(
      () => calcSpringPhysics({ ...themeVibe.physics, ...mergedTransition }),
      [themeVibe.physics, mergedTransition]
    );

    const physicsRequested = !!physics || !!drag || layout === 'physics';
    const isSVG = typeof as === 'string' && SVG_TAGS.has(as);

    /* ---------- refs ---------- */
    const innerRef = useRef<HTMLElement | null>(null);
    const placeholderRef = useRef<HTMLDivElement | null>(null);
    const [box, setBox] = useState<BodyBox | null>(null);
    const [flowPosition, setFlowPosition] = useState<string>('static');
    const flowPositionInitRef = useRef(false);

    /* ---------- rigid body ---------- */
    const spawnOffset = useMemo(() => {
      const t = extractMotionTarget(initial, variants);
      return t ? { x: t.x ?? 0, y: t.y ?? 0 } : undefined;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const bodyProps: BodyPhysicsProps = useMemo(
      () => ({
        restitution, friction, density, mass, linearDamping, angularDamping,
        gravityScale, ccd, canSleep, lockRotations, lockTranslations,
      }),
      [restitution, friction, density, mass, linearDamping, angularDamping,
       gravityScale, ccd, canSleep, lockRotations, lockTranslations]
    );

    const gravityOpts =
      typeof gravityUI === 'object' && gravityUI !== null ? gravityUI : {};

    const {
      body,
      ready: bodyReady,
      transform,
      x,
      y,
      rotate,
      setTarget,
      clearTarget,
      applyImpulsePx,
    } = useBody({
      enabled: physicsRequested,
      type: physics === 'fixed' ? 'fixed' : 'dynamic',
      element: innerRef,
      spawnOffset,
      relative: isSVG,
      physicsProps: activePhysics,
      layoutId,
      bodyProps,
      gravity:
        physicsRequested && (physics === true || !!gravityUI)
          ? {
              strength: gravityOpts.strength ?? 0.9,
              range: gravityOpts.range ?? 280,
              axis: gravityOpts.axis ?? 'both',
            }
          : undefined,
      onMeasure: useCallback((b: BodyBox) => {
        setBox(b);
        /* capture the in-flow position exactly once — afterwards the
           element is absolutely positioned and re-reading it would flip
           the placeholder off and collapse the layout slot */
        if (!flowPositionInitRef.current) {
          flowPositionInitRef.current = true;
          const el = innerRef.current;
          if (el && typeof getComputedStyle === 'function') {
            try {
              setFlowPosition(getComputedStyle(el).position || 'static');
            } catch {
              /* noop */
            }
          }
        }
      }, []),
      onUpdate: onPhysicsUpdate,
    });

    const physicsMode = physicsRequested && !!body && !isSVG;
    const svgPhysicsMode = physicsRequested && !!body && isSVG;
    const activePhysicsMode = physicsMode || svgPhysicsMode;

    /* ---------- physics drag (before layout so its draggingRef can gate
       the layout target sync) ---------- */
    const measureDragBox = useCallback(() => {
      const b = box;
      if (!b) return null;
      return {
        center: { x: x.get() + b.width / 2, y: y.get() + b.height / 2 },
        width: b.width,
        height: b.height,
      };
    }, [box, x, y]);

    /* physicsMode is only known after `body` exists; drag controls are
       nulled until then, so ordering here is safe. */
    const provisionalPhysicsMode = physicsRequested && !!body;
    const layoutSyncRef = useRef<(() => void) | null>(null);

    const dragApi = usePhysicsDrag(
      provisionalPhysicsMode && !isSVG && !!drag ? { setTarget, clearTarget } : null,
      innerRef,
      {
        enabled: !!drag,
        axis: drag === 'x' || drag === 'y' ? drag : 'both',
        constraints: typeof drag === 'object' && drag !== null ? drag : dragConstraints,
        onRelease: () => layoutSyncRef.current?.(),
        onDragStart: (props as any).onDragStart,
        onDragEnd: (props as any).onDragEnd,
      },
      ppu,
      measureDragBox
    );

    /* presence must be known before layout sync so exiting elements
       stop chasing layout targets (and don't block AnimatePresence) */
    const [isPresent, safeToRemove] = usePresence();

    /* ---------- layout (Impulse-FLIP) ---------- */
    const layoutApi = usePhysicalLayout({
      body,
      setTarget,
      clearTarget,
      layout,
      layoutId,
      transition: mergedTransition,
      elementRef: innerRef,
      placeholderRef,
      physicsMode: provisionalPhysicsMode && !isSVG && isPresent,
      draggingRef: dragApi.draggingRef,
      pixelsPerUnit: ppu,
      isPresent,
    });
    layoutSyncRef.current = layoutApi.syncTarget;

    /* ---------- viewport / in-view ---------- */
    const innerRefForView = innerRef;
    const isInView = useVibeInView(innerRefForView, {
      ...(viewport as any),
      physicsImpulse:
        typeof (whileInView as any)?.physics === 'number'
          ? (whileInView as any).physics
          : (whileInView as any)?.physics === true
            ? 5
            : 0,
    });

    /* ---------- parallax (motion mode only — physics owns y) ---------- */
    const { scrollYProgress } = useVibeScroll();
    const parallaxY = useTransform(
      scrollYProgress,
      [0, 1],
      [0, typeof parallax === 'object' && parallax !== null ? parallax.y ?? 0 : typeof parallax === 'number' ? parallax : 0]
    );
    const parallaxRotate = useTransform(
      scrollYProgress,
      [0, 1],
      [0, typeof parallax === 'object' && parallax !== null ? parallax.rotate ?? 0 : 0]
    );

    /* ---------- animate / whileInView -> physics targets ---------- */
    const animTarget = useMemo(
      () => extractMotionTarget(animate, variants),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [animate, variants]
    );
    const wivTarget = useMemo(
      () => extractMotionTarget(whileInView, variants),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [whileInView, variants]
    );
    const desiredTarget = animTarget ?? (isInView ? wivTarget : null);

    useEffect(() => {
      if (!activePhysicsMode || !body) return;
      if (dragApi.draggingRef.current) return;

      if (desiredTarget) {
        const b = box;
        if (!b) return;
        /* framer x/y = translate px from the layout origin (container 0,0).
           Unspecified axes fall back to the layout-cell target, or hold
           position when there is no layout target at all. */
        const lt = layoutApi.getLayoutTarget();
        const pos: { x?: number; y?: number } = {};
        if (desiredTarget.x !== undefined) {
          pos.x = pxToWorldX(desiredTarget.x + b.width / 2, ppu);
        } else if (lt) {
          pos.x = pxToWorldX(lt.x, ppu);
        }
        if (desiredTarget.y !== undefined) {
          pos.y = pxToWorldY(desiredTarget.y + b.height / 2, ppu);
        } else if (lt) {
          pos.y = pxToWorldY(lt.y, ppu);
        }
        setTarget(pos, {
          stiffness: activePhysics.stiffness,
          damping: activePhysics.damping,
          mass: activePhysics.mass,
        });
      } else {
        layoutSyncRef.current?.();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      activePhysicsMode, body, desiredTarget?.x, desiredTarget?.y,
      box?.width, box?.height, isInView,
      activePhysics.stiffness, activePhysics.damping,
    ]);

    /* ---------- physicsExit ---------- */
    const exitFiredRef = useRef(false);
    useEffect(() => {
      if (isPresent) {
        exitFiredRef.current = false;
        return;
      }
      if (exitFiredRef.current) return;
      exitFiredRef.current = true;
      /* Unconditional fallback — presence must ALWAYS resolve, even if
         the body is missing or the eject check never fires. */
      const fallback = setTimeout(() => safeToRemove(), 1800);

      /* Physics mode: eject the body and unmount on viewport exit.
         Non-physics: nothing to eject — the injected exit fade (or the
         user's own exit) resolves presence normally; the fallback timer
         remains as a backstop. */
      if (!(physicsExit && activePhysicsMode && body)) {
        return () => clearTimeout(fallback);
      }

      const dir = Math.random() > 0.5 ? 1 : -1;
      /* screen-down exit => positive pixel impulse (y flips to world -y) */
      applyImpulsePx({ x: dir * 2.2, y: 4.5 });
      try {
        body.setAngvel(dir * (1.5 + Math.random() * 3), true);
      } catch {
        /* noop */
      }

      /* Unmount once the element leaves the viewport — measured in real
         viewport coordinates via getBoundingClientRect (body.translation
         is container-space and can't be compared to innerHeight). */
      const el = innerRef.current;
      const start = performance.now();
      const check = () => {
        const r = el?.getBoundingClientRect();
        const offscreen = r ? r.top > window.innerHeight + 200 : false;
        if (offscreen || performance.now() - start > 1600) {
          clearTimeout(fallback);
          safeToRemove();
          return;
        }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
      return () => clearTimeout(fallback);
    }, [isPresent, physicsExit, activePhysicsMode, body, applyImpulsePx, ppu, safeToRemove]);

    /* ---------- placeholder visibility ---------- */
    const needsPlaceholder =
      activePhysicsMode &&
      !isSVG &&
      (flowPosition === 'static' || flowPosition === 'relative' || flowPosition === 'sticky');

    /* ---------- combined ref ---------- */
    const combinedRef = useCallback(
      (node: any) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as any).current = node;
      },
      [ref]
    );

    /* ---------- style assembly ---------- */
    const placeholderStyle: React.CSSProperties = {
      width: box?.width ?? undefined,
      height: box?.height ?? undefined,
      pointerEvents: 'none',
      flex: '0 0 auto',
      visibility: box ? 'visible' : 'hidden',
    } as React.CSSProperties;

    let mergedStyle: any;
    if (activePhysicsMode) {
      mergedStyle = {
        ...userStyle,
        ...(isSVG
          ? {}
          : { position: 'absolute' as const, left: 0, top: 0 }),
        x: transform.x,
        y: transform.y,
        rotate: transform.rotation,
        transformOrigin: '50% 50%',
      };
    } else {
      const parallaxStyles = parallax
        ? { y: parallaxY, rotate: parallaxRotate }
        : {};
      mergedStyle = {
        ...userStyle,
        ...layoutApi.style,
        ...parallaxStyles,
        ...(isSVG
          ? { transformBox: 'fill-box' as any, transformOrigin: 'center' }
          : {}),
      };
    }

    /* ---------- props passed to the motion component ---------- */
    const passthroughProps: Record<string, any> = {
      animate,
      initial,
      exit:
        physicsExit && !exit
          ? {
              opacity: 0,
              /* physics mode: presence must stay alive while the body
                 ejects — safeToRemove cuts this short on viewport exit */
              transition: activePhysicsMode
                ? { duration: 1.7, ease: 'linear' }
                : { duration: 0.6, ease: 'easeOut' },
            }
          : exit,
      whileHover: (rest as any).whileHover,
      whileTap: (rest as any).whileTap,
      whileFocus: (rest as any).whileFocus,
      whileInView,
      variants,
    };
    const sanitizedProps = activePhysicsMode
      ? stripPhysicsTransformProps(passthroughProps)
      : passthroughProps;

    /* merged pointer handlers: physics drag + user handlers */
    const physicsEvents = activePhysicsMode
      ? {
          onPointerDown: (e: any) => {
            dragApi.handlers.onPointerDown(e);
            (rest as any).onPointerDown?.(e);
          },
          onPointerMove: (e: any) => {
            dragApi.handlers.onPointerMove(e);
            (rest as any).onPointerMove?.(e);
          },
          onPointerUp: (e: any) => {
            dragApi.handlers.onPointerUp(e);
            (rest as any).onPointerUp?.(e);
          },
          onPointerCancel: (e: any) => {
            dragApi.handlers.onPointerCancel(e);
            (rest as any).onPointerCancel?.(e);
          },
          onPointerLeave: (e: any) => {
            (rest as any).onPointerLeave?.(e);
          },
        }
      : {};

    const Component = (motion as any)[as];

    return (
      <>
        {needsPlaceholder && (
          <div ref={placeholderRef} aria-hidden style={placeholderStyle} />
        )}
        {/* layout props must NEVER reach framer once physics is intended —
            even during the provisional window before `body` exists.
            MeasureLayout registers a usePresence id that can never be
            completed, which permanently ghosts AnimatePresence exits. */}
        <Component
          {...rest}
          {...sanitizedProps}
          {...(!physicsRequested && layout !== undefined ? { layout, layoutId } : {})}
          {...(!activePhysicsMode && drag
            ? {
                drag,
                dragConstraints: dragConstraints as any,
                dragElastic,
                dragMomentum,
                dragTransition,
                dragListener,
                dragControls,
              }
            : {})}
          {...(!physicsRequested && layoutScroll !== undefined ? { layoutScroll } : {})}
          {...(!physicsRequested && layoutRoot !== undefined ? { layoutRoot } : {})}
          viewport={viewport}
          transition={mergedTransition as any}
          style={mergedStyle}
          ref={combinedRef}
          {...physicsEvents}
        >
          {children}
        </Component>
      </>
    );
  }
);

(VibeMotion as any).__isVibe = true;
(VibeMotion as any).displayName = 'VibeMotion';

/* ------------------------------------------------------------------ */
/*  vibe proxy — STABLE component identity per tag (cached).           */
/*  Creating a new component type on every property access would       */
/*  remount the subtree on each parent render; the cache prevents it.  */
/* ------------------------------------------------------------------ */

const componentCache = new Map<string, React.ForwardRefExoticComponent<any>>();

function getVibeComponent(tag: string) {
  let comp = componentCache.get(tag);
  if (!comp) {
    comp = React.forwardRef((props: any, ref: any) => (
      <VibeMotion as={tag} {...props} ref={ref} />
    ));
    (comp as any).__isVibe = true;
    (comp as any).displayName = `vibe.${tag}`;
    componentCache.set(tag, comp);
  }
  return comp;
}

type VibeComponents = {
  [K in Exclude<typeof elements[number], 'body'>]: React.ForwardRefExoticComponent<any>;
};

type VibeExport = VibeComponents & {
  motion: typeof VibeMotion;
  body: typeof VibeBody;
};



/**
 * vibe.body: a standalone physics-driven wrapper (motion.div powered).
 */
export const VibeBody: React.FC<{
  children: React.ReactNode;
  type?: 'dynamic' | 'fixed';
  initialPosition?: { x: number; y: number };
  style?: React.CSSProperties;
}> = ({ children, type = 'dynamic', initialPosition, style }) => {
  const { body, transform } = useBody({
    type,
    position: initialPosition
      ? { x: initialPosition.x + 50, y: initialPosition.y + 50 }
      : undefined,
    size: { width: 100, height: 100 },
  });

  return (
    <motion.div
      style={{
        x: transform.x,
        y: transform.y,
        rotate: transform.rotation,
        position: 'absolute',
        ...style,
      }}
    >
      {children}
    </motion.div>
  );
};



const vibeTarget = { motion: VibeMotion, body: VibeBody } as Record<string, unknown>;

/**
 * `vibe` must stay a Proxy end-to-end: spreading a Proxy over `{}` copies
 * no keys, so `vibe.div` would be undefined at runtime.
 */
export const vibe = new Proxy(vibeTarget, {
  get(target, prop: string) {
    if (prop in target) return target[prop];
    if ((elements as readonly string[]).includes(prop)) {
      return getVibeComponent(prop);
    }
    return undefined;
  },
}) as unknown as VibeExport;
