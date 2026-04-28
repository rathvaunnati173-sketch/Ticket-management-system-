import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const HomePage = () => {
  const slideDefs = useMemo(
    () => [
      {
        id: "slide-1",
        candidates: [
          "/hero/slide-1.jpg",
          "/hero/slide-1.png",
          "/hero/slide-1.webp",
          "/hero/slide-1.jpeg",
        ],
      },
      {
        id: "slide-2",
        candidates: [
          "/hero/slide-2.jpg",
          "/hero/slide-2.png",
          "/hero/slide-2.webp",
          "/hero/slide-2.jpeg",
        ],
      },
      {
        id: "slide-3",
        candidates: [
          "/hero/slide-3.jpg",
          "/hero/slide-3.png",
          "/hero/slide-3.webp",
          "/hero/slide-3.jpeg",
        ],
      },
    ],
    [],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [resolvedSlides, setResolvedSlides] = useState(() => slideDefs.map(() => null));
  const [missingSlideIds, setMissingSlideIds] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const resolveOne = (candidates) =>
      new Promise((resolve) => {
        const tryNext = (index) => {
          if (index >= candidates.length) {
            resolve(null);
            return;
          }

          const src = candidates[index];
          const image = new Image();
          image.onload = () => resolve(src);
          image.onerror = () => tryNext(index + 1);
          image.src = src;
        };

        tryNext(0);
      });

    (async () => {
      const resolved = await Promise.all(
        slideDefs.map((slide) => resolveOne(slide.candidates)),
      );

      if (!isMounted) return;

      setResolvedSlides(resolved);

      const missing = slideDefs
        .map((slide, index) => (resolved[index] ? null : slide.id))
        .filter(Boolean);

      setMissingSlideIds(missing);

      if (missing.length > 0) {
        // eslint-disable-next-line no-console
        console.warn(
          `[HomePage] Missing slider images: ${missing.join(
            ", ",
          )}. Add them under frontend/public/hero/ as slide-*.jpg (or .png/.webp).`,
        );
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [slideDefs]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReducedMotion || slideDefs.length <= 1) return undefined;

    const intervalMs = 4500;
    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slideDefs.length);
    }, intervalMs);

    return () => window.clearInterval(intervalId);
  }, [slideDefs.length]);

  return (
    <div className="min-h-screen w-full relative font-sans overflow-hidden bg-slate-950">
      {/* Background slider */}
      <div className="absolute inset-0">
        {slideDefs.map((slide, index) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            className={[
              "absolute inset-0 bg-cover bg-center bg-no-repeat",
              "transition-opacity duration-1000 ease-in-out",
              "will-change-[opacity]",
              index === activeIndex ? "opacity-100" : "opacity-0",
            ].join(" ")}
            style={{
              backgroundImage: `url(${
                resolvedSlides[index] ?? slide.candidates[0]
              })`,
            }}
            aria-hidden="true"
          />
        ))}
      </div>

      {/* Overlay (40–50% opacity) */}
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" />

      <div className="relative z-10 text-white flex items-center justify-center min-h-screen">
        <section className="text-center px-6">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
          ServiceDesk Management System
          </h2>

          <p className="text-lg md:text-xl max-w-2xl mx-auto mb-10 text-gray-200">
           "A structured ticket management solution designed with separate user and company portals to facilitate seamless communication and faster issue resolution."
          </p>

          {/* Single Login Button */}
          <div className="flex justify-center">
            <Link
              to="/login"
              className="group bg-white text-black px-10 py-4 rounded-xl font-semibold hover:bg-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 no-underline hover:no-underline"
            >
              <div className="flex flex-col items-center">
                <span className="text-lg">Start Now</span>
                <span className="text-sm text-gray-500 font-normal mt-1">
                  Manage & resolve user issues efficiently.
                </span>
              </div>
            </Link>
          </div>

          {/* Additional Info */}
          <div className="mt-12 text-gray-300 text-sm">
            
          </div>
        </section>
      </div>

      {import.meta.env.DEV && missingSlideIds.length > 0 ? (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-4 w-full max-w-2xl">
          <div className="bg-black/60 text-white border border-white/10 rounded-xl px-4 py-3 text-sm">
            Missing slider images: {missingSlideIds.join(", ")}. Add them to `frontend/public/hero/` as `slide-*.jpg` (or `.png`/`.webp`).
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default HomePage;
