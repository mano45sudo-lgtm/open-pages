// The flower on the front page: it blooms once, then opens and closes a little, for ever.
// The end of the film is its last seconds backwards and forwards again, so the loop has no cut.
(() => {
  const film = document.getElementById("bloom"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const OPEN = 10.95; // seconds: in full bloom
  let onScreen = false, loading = false;
  film.addEventListener("ended", () => { film.currentTime = OPEN; film.play().catch(() => {}); });
  film.addEventListener("loadeddata", () => film.classList.add("ready"));
  // Fetched only where it is shown, and whole: some hosts can't send part of a film, and then it can't jump to OPEN.
  async function load() {
    if (loading) return;
    loading = true;
    try {
      const reply = await fetch("media/bloom.mp4");
      if (!reply.ok) throw reply.status;
      film.src = URL.createObjectURL(await reply.blob());
      update();
    } catch { loading = false; } // tried again the next time it comes on screen
  }
  function update() {
    if (!onScreen) return film.pause();
    if (!film.src) return load();
    if (still.matches) { film.pause(); film.currentTime = OPEN; } else film.play().catch(() => {});
  }
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(film);
  still.addEventListener("change", update);
})();
