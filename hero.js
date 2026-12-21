// The flower on the front page: it blooms once, then opens and closes a little, for ever.
// The end of the film is its last seconds backwards and forwards again, so the loop has no cut.
(() => {
  const film = document.getElementById("bloom"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const OPEN = 10.95; // seconds: in full bloom
  let onScreen = false;
  film.addEventListener("ended", () => { film.currentTime = OPEN; film.play().catch(() => {}); });
  film.addEventListener("loadeddata", () => film.classList.add("ready"));
  function update() {
    if (!onScreen) return film.pause();
    if (!film.src) film.src = "media/bloom.mp4"; // fetched only where it is shown
    if (still.matches) { film.pause(); film.currentTime = OPEN; } else film.play().catch(() => {});
  }
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(film);
  still.addEventListener("change", update);
})();
