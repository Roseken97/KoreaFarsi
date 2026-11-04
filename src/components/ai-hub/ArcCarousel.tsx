"use client";

import { useRouter } from "next/navigation";
import {
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";
import { motion, type PanInfo, AnimatePresence } from "motion/react";
import {
  ArrowForwardIcon,
  ChevronIcon,
  SparkleIcon,
  WatchIcon,
} from "@/components/icons";

export type ArcCard = {
  key: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  bg: string;
  text: string;
  href: string;
  /** Korean name of the mode, shown on the bottom pill. */
  korean: string;
  /** Whether the mode is usable yet (only Chat today). */
  live: boolean;
  /** Illustration for the image area; the mode's icon stands in without one. */
  Illustration?: ComponentType<SVGProps<SVGSVGElement>>;
};

export type ArcCardLabels = {
  start: string;
  soon: string;
  live: string;
  of: string;
};

/** Round glass chip with a progress ring, like the stat chips on the reference cards. */
function RingChip({
  value,
  label,
  progress,
}: {
  value: ReactNode;
  label: string;
  progress: number;
}) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-12 place-items-center rounded-full bg-white/10 backdrop-blur-md">
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="white"
          strokeOpacity="0.2"
          strokeWidth="2.5"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={`${c * progress} ${c}`}
        />
      </svg>
      <span className="relative flex flex-col items-center leading-none text-white">
        <span className="text-[13px] font-bold">{value}</span>
        <span className="mt-0.5 text-[10px] font-medium text-white/90">
          {label}
        </span>
      </span>
    </span>
  );
}

/**
 * Card silhouette from the reference: large rounded corners with a soft dip carved
 * into the top edge. Drawn in a 90x130 box, the same 9/13 ratio as the card, so the
 * curves stay true when the mask is stretched to the card's size.
 */
const CARD_SHAPE =
  "M10 0H27C33 0 33.5 7 40 7H50C56.5 7 57 0 63 0H80A10 10 0 0 1 90 10V120A10 10 0 0 1 80 130H10A10 10 0 0 1 0 120V10A10 10 0 0 1 10 0Z";
/** The same silhouette laid out wide (160x100, the 16/10 ratio of the landscape card). */
const WIDE_SHAPE =
  "M12 0H60C66 0 66.5 6 73 6H87C93.5 6 94 0 100 0H148A12 12 0 0 1 160 12V88A12 12 0 0 1 148 100H12A12 12 0 0 1 0 88V12A12 12 0 0 1 12 0Z";
const maskOf = (box: string, path: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' preserveAspectRatio='none'><path d='${path}'/></svg>`)}") center / 100% 100% no-repeat`;
const SHAPES = {
  portrait: {
    box: "0 0 90 130",
    path: CARD_SHAPE,
    mask: maskOf("0 0 90 130", CARD_SHAPE),
  },
  landscape: {
    box: "0 0 160 100",
    path: WIDE_SHAPE,
    mask: maskOf("0 0 160 100", WIDE_SHAPE),
  },
};

/**
 * Large premium carousel matching contemporary Korean aesthetic.
 * 3D-style cards with large character illustrations, infinite loop.
 */
export function ArcCarousel({
  cards,
  labels,
  formatNumber,
  shape = "portrait",
  onChange,
}: {
  cards: ArcCard[];
  labels: ArcCardLabels;
  formatNumber: (n: number) => string;
  /** "landscape": a wide, gently floating card (AI Hub under the robot); "portrait": the tall card. */
  shape?: "portrait" | "landscape";
  /** Called with the card's key whenever the learner moves to another card. */
  onChange?: (key: string) => void;
}) {
  const wide = shape === "landscape";
  const silhouette = SHAPES[shape];
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 1000 : -1000,
      opacity: 0,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      zIndex: 0,
      x: dir < 0 ? 1000 : -1000,
      opacity: 0,
    }),
  };

  function go(next: number, dir: number) {
    setDirection(dir);
    setIndex(next);
    onChange?.(cards[next].key);
  }

  function navigate(delta: number) {
    const next = index + delta;
    go(next < 0 ? cards.length - 1 : next % cards.length, delta);
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const swipeThreshold = 50;
    const velocity = Math.abs(info.velocity.x);
    const offset = Math.abs(info.offset.x);

    if (velocity > 500 || offset > swipeThreshold) {
      if (info.offset.x < -swipeThreshold) navigate(1);
      else if (info.offset.x > swipeThreshold) navigate(-1);
    }
  }

  const card = cards[index];

  const bgColorMap: Record<string, { circle: string; accent: string }> = {
    "bg-gradient-to-br from-[#a07ccc] to-[#6a479e]": {
      circle: "bg-white/10",
      accent: "border-purple-400/30",
    },
    "bg-gradient-to-br from-[#7690ea] to-[#3a4a93]": {
      circle: "bg-white/10",
      accent: "border-violet-400/30",
    },
    "bg-gradient-to-br from-[#e98a8f] to-[#a2434d]": {
      circle: "bg-white/10",
      accent: "border-purple-400/30",
    },
    "bg-gradient-to-br from-[#4fb89b] to-[#1f6e5c]": {
      circle: "bg-white/10",
      accent: "border-indigo-400/30",
    },
    "bg-gradient-to-br from-[#d99a4f] to-[#8a5612]": {
      circle: "bg-white/10",
      accent: "border-purple-400/30",
    },
  };

  const colors = bgColorMap[card.bg] || {
    circle: "bg-white/10",
    accent: "border-purple-400/30",
  };

  return (
    <div className="relative w-full">
      {/* Carousel container */}
      <div className="relative w-full mx-auto overflow-hidden">
        {/* Card */}
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={card.key}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 260, damping: 30 },
              opacity: { duration: 0.3 },
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            dragTransition={{ power: 0.2, timeConstant: 200 }}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={(e, info) => {
              onDragEnd(e, info);
              setIsDragging(false);
            }}
            className={`w-full px-4 cursor-grab active:cursor-grabbing ${wide ? "pt-3 pb-6" : ""}`}
          >
            <motion.button
              type="button"
              onClick={() => !isDragging && router.push(card.href)}
              className={`relative mx-auto block w-full ${wide ? "w-[88%]! max-w-[380px] aspect-[16/10]" : "max-w-[340px] aspect-[9/13]"}`}
              animate={wide && !isDragging ? { y: [0, -7, 0] } : undefined}
              transition={
                wide
                  ? { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
                  : undefined
              }
              whileHover={wide ? undefined : { y: -8 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* soft floor shadow (box-shadow can't follow the masked shape) */}
              <div
                className={`absolute rounded-full bg-black/50 blur-2xl ${wide ? "inset-x-12 -bottom-5 h-10" : "inset-x-8 -bottom-4 h-16"}`}
              />
              {wide && (
                <div
                  aria-hidden="true"
                />
              )}
              <div
                className={`absolute inset-0 ${card.bg}`}
                style={{ mask: silhouette.mask, WebkitMask: silhouette.mask }}
              >
                {/* Overlay effects */}
                <div className="absolute inset-0">
                  {/* Subtle shine */}
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.15),transparent_70%)]" />
                </div>

                {wide ? (
                  /* Landscape: one glass panel; title and chips at the start, the illustration floating at the end, actions along the bottom */
                  <div className="relative z-10 h-full px-2.5 pt-[5.5%] pb-2.5">
                    <div className="relative h-full overflow-hidden rounded-[26px] border border-white/10 bg-white/10">
                      <div
                        className={`absolute -end-6 top-2 size-40 rounded-full ${colors.circle} blur-2xl opacity-80`}
                      />
                      <motion.div
                        animate={{ y: isDragging ? 0 : [0, -8, 0] }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="absolute end-1 top-1 bottom-[62px] z-10 flex w-[46%] items-center justify-center"
                      >
                        {card.Illustration ? (
                          <card.Illustration className="h-full w-full drop-shadow-[0_12px_18px_rgba(0,0,0,0.3)]" />
                        ) : (
                          <card.Icon
                            width={84}
                            height={84}
                            className={`${card.text} drop-shadow-[0_8px_24px_rgba(0,0,0,0.3)]`}
                          />
                        )}
                      </motion.div>
                      <div className="absolute start-3 top-2.5 z-20 flex flex-col items-start gap-2">
                        <h2
                          className={`font-display text-2xl leading-tight font-bold tracking-tight ${card.text}`}
                        >
                          {card.label}
                        </h2>
                        <div className="flex gap-1.5">
                          <RingChip
                            value={formatNumber(index + 1)}
                            label={`${labels.of} ${formatNumber(cards.length)}`}
                            progress={(index + 1) / cards.length}
                          />
                          <RingChip
                            value={
                              card.live ? (
                                <SparkleIcon width={14} height={14} />
                              ) : (
                                <WatchIcon width={14} height={14} />
                              )
                            }
                            label={card.live ? labels.live : labels.soon}
                            progress={card.live ? 1 : 0.25}
                          />
                        </div>
                      </div>
                      <div className="absolute inset-x-2 bottom-2 z-20 flex items-center gap-2">
                        <span className="flex h-11 items-center gap-2 rounded-full bg-white/15 ps-1.5 pe-3.5 text-white backdrop-blur-xl">
                          <span className="grid size-8 place-items-center rounded-full bg-white/20">
                            <card.Icon width={15} height={15} />
                          </span>
                          <span lang="ko" className="text-[13px] font-bold">
                            {card.korean}
                          </span>
                        </span>
                        <span className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full bg-black/25 px-3 text-[13px] font-bold text-white backdrop-blur-xl">
                          <span className="truncate">
                            {card.live ? labels.start : labels.soon}
                          </span>
                        </span>
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-purple-800 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.6)]">
                          <ArrowForwardIcon width={18} height={18} />
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Content container: title under the notch, then the image card holding chips, character and buttons */}
                    <div className="relative z-10 flex h-full flex-col px-3 pt-[9%] pb-3">
                      <h2
                        className={`text-center text-3xl font-display font-bold tracking-tight ${card.text}`}
                      >
                        {card.label}
                      </h2>

                      {/* Image card */}
                      <div className="relative mt-3 min-h-0 flex-1 overflow-hidden rounded-[30px] border border-white/10 bg-white/10">
                        {/* Glow effect */}
                        <div
                          className={`absolute inset-10 rounded-full ${colors.circle} blur-2xl opacity-70`}
                        />

                        {/* Mode illustration (the mode's icon without one) */}
                        <motion.div
                          animate={{ y: isDragging ? 0 : [0, -12, 0] }}
                          transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="absolute inset-x-4 top-[20%] bottom-[22%] z-10 flex items-center justify-center"
                        >
                          {card.Illustration ? (
                            <card.Illustration className="h-full w-full drop-shadow-[0_16px_24px_rgba(0,0,0,0.3)]" />
                          ) : (
                            <card.Icon
                              width={140}
                              height={140}
                              className={`${card.text} drop-shadow-[0_8px_24px_rgba(0,0,0,0.3)]`}
                            />
                          )}
                        </motion.div>

                        {/* Top row: progress chips (start side) and glass buttons (end side) */}
                        <div className="absolute inset-x-3 top-3 z-20 flex items-start justify-between">
                          <div className="flex gap-1.5">
                            <RingChip
                              value={formatNumber(index + 1)}
                              label={`${labels.of} ${formatNumber(cards.length)}`}
                              progress={(index + 1) / cards.length}
                            />
                            <RingChip
                              value={
                                card.live ? (
                                  <SparkleIcon width={14} height={14} />
                                ) : (
                                  <WatchIcon width={14} height={14} />
                                )
                              }
                              label={card.live ? labels.live : labels.soon}
                              progress={card.live ? 1 : 0.25}
                            />
                          </div>
                          <div
                            className="flex flex-col gap-2"
                            aria-hidden="true"
                          >
                            <span className="grid size-11 place-items-center rounded-full bg-white text-purple-800 shadow-[0_6px_14px_-6px_rgba(0,0,0,0.5)]">
                              <card.Icon width={20} height={20} />
                            </span>
                            <span className="grid size-11 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md">
                              <ArrowForwardIcon
                                width={16}
                                height={16}
                                className="-rotate-45 rtl:rotate-45"
                              />
                            </span>
                          </div>
                        </div>

                        {/* Bottom row: frosted pills and the white round action button */}
                        <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-center gap-2">
                          <span className="flex h-12 items-center gap-2 rounded-full bg-white/15 ps-1.5 pe-3.5 text-white backdrop-blur-xl">
                            <span className="grid size-9 place-items-center rounded-full bg-white/20">
                              <card.Icon width={16} height={16} />
                            </span>
                            <span lang="ko" className="text-[13px] font-bold">
                              {card.korean}
                            </span>
                          </span>
                          <span className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-black/25 px-3 text-[13px] font-bold text-white backdrop-blur-xl">
                            <span className="truncate">
                              {card.live ? labels.start : labels.soon}
                            </span>
                          </span>
                          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-purple-800 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.6)]">
                            <ArrowForwardIcon width={20} height={20} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
              {/* hairline edge following the shape (a border can't follow a mask) */}
              <svg
                viewBox={silhouette.box}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <path
                  d={silhouette.path}
                  fill="none"
                  stroke="white"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation indicators */}
      <div
        className={`flex justify-center items-center gap-4 ${wide ? "mt-7" : "mt-12"}`}
      >
        {/* Previous button */}
        <motion.button
          onClick={() => navigate(-1)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-full border border-purple-400/30 hover:border-purple-300/60 hover:bg-white/5 transition-all"
          aria-label="Previous slide"
        >
          {/* ChevronIcon points toward the end edge; flipped, it points to the start edge where this button sits */}
          <ChevronIcon
            width={20}
            height={20}
            className="rotate-180 text-purple-200"
          />
        </motion.button>

        {/* Dots */}
        <div className="flex gap-3">
          {cards.map((_, i) => (
            <motion.button
              key={i}
              onClick={() => go(i, i > index ? 1 : -1)}
              animate={{
                width: i === index ? 28 : 8,
                opacity: i === index ? 1 : 0.3,
              }}
              className={`h-2 rounded-full transition-colors ${
                i === index
                  ? "bg-gradient-to-r from-purple-300 to-violet-300"
                  : "bg-purple-400/20"
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        {/* Next button */}
        <motion.button
          onClick={() => navigate(1)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-full border border-purple-400/30 hover:border-purple-300/60 hover:bg-white/5 transition-all"
          aria-label="Next slide"
        >
          <ChevronIcon width={20} height={20} className="text-purple-200" />
        </motion.button>
      </div>

      {/* Slide counter */}
      <div
        dir="ltr"
        className="text-center mt-8 text-xs text-purple-200 font-medium tracking-widest"
      >
        {String(index + 1).padStart(2, "0")} /{" "}
        {String(cards.length).padStart(2, "0")}
      </div>
    </div>
  );
}
