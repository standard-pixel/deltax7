(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealItems = [...document.querySelectorAll(".reveal")];
  if (reduce) return;

  if (window.gsap && window.ScrollTrigger) {
    document.documentElement.classList.add("js-motion");
    window.gsap.registerPlugin(window.ScrollTrigger);
    revealItems.forEach((item) => {
      window.gsap.fromTo(item, { y: 34, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: { trigger: item, start: "top 88%", once: true },
        onComplete: () => item.classList.add("is-visible"),
      });
    });
    window.gsap.to(".hero-scene", {
      yPercent: 8,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 },
    });
  } else if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  }
})();
