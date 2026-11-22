import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:4173";
const lessons = JSON.parse(
  await readFile(new URL("../../generated/lessons.json", import.meta.url), "utf8"),
);
const chapters = JSON.parse(
  await readFile(new URL("../../generated/arcs.json", import.meta.url), "utf8"),
);
const hasImage = (path) =>
  !!path && existsSync(new URL("../../apps/web/dist" + path, import.meta.url));
const wordFor = (lesson, id) => lesson.vocab.find((word) => word.id === id);

// Read the source in order so a misplaced inline exercise fails the walkthrough.
function sessionSteps(lesson) {
  const steps = [];
  const inline = new Set();
  let reading = [];
  for (const block of lesson.pages.flatMap((page) => page.blocks)) {
    if (block.kind !== "exercise") {
      reading.push(block);
      continue;
    }
    if (reading.length) steps.push(reading);
    reading = [];
    inline.add(block.exerciseId);
    steps.push(lesson.exercises.find((exercise) => exercise.id === block.exerciseId));
  }
  if (reading.length) steps.push(reading);
  return [...steps, ...lesson.exercises.filter((exercise) => !inline.has(exercise.id))];
}

assert.equal(chapters.length, 2);
assert.equal(lessons.length, 11);
assert.deepEqual(chapters.flatMap((chapter) => chapter.lessons), lessons.map((lesson) => lesson.id));
assert.ok(lessons.every((lesson) => lesson.pages?.length));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
  });
  const errors = [];
  context.on("page", (page) =>
    page.on("pageerror", (error) => errors.push(error.message)),
  );
  let page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.locator(".arcs").waitFor();

  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  const viewport = (width) => page.setViewportSize({ width, height: 844 });
  const fitViewport = () => page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth <= root.clientWidth;
  });
  const blocksOnPage = () => page.locator(".comic-block");
  const played = new Set();
  const practiced = new Set();
  let panels = 0;
  let deckClips = 0;
  let inspectedWord = false;

  async function reopen() {
    await page.close();
    page = await context.newPage();
    await page.goto(url);
    await page.locator(".arcs").waitFor();
  }

  async function checkPath(completed) {
    await page.waitForFunction(
      (count) => document.querySelectorAll(".route .ghost-button").length === count,
      completed,
    );
    assert.equal(await page.locator(".route-row.locked").count(), Math.max(0, lessons.length - completed - 1));
    assert.ok(await fitViewport());
  }

  async function checkDeck(cardCount, dueCount) {
    await button("Flashcards").click();
    const pending = dueCount === 1 ? "1 repaso pendiente" : dueCount + " repasos pendientes";
    await page.getByRole("heading", { name: pending, exact: true }).waitFor();
    assert.equal(await page.locator(".word-list button").count(), cardCount);
    assert.equal(await button("Repasar").isDisabled(), dueCount === 0);
    await button("Camino").click();
  }

  async function heard(audio, clip) {
    await page.waitForFunction(
      (src) => [...document.querySelectorAll("audio")].some(
        (element) => element.getAttribute("src") === src && element.currentTime > 0,
      ),
      clip,
    );
    assert.equal(await audio.getAttribute("src"), clip);
    played.add(clip);
    await audio.evaluate((element) => {
      element.pause();
      element.currentTime = 0;
    });
  }

  async function exerciseStep(lesson, exercise, last) {
    const next = button(last ? "Terminar sesión" : "Continuar");
    await page.getByRole("heading", { name: exercise.prompt.es, exact: true }).waitFor();
    const line = lesson.story.find((item) => item.id === exercise.lineId);
    if (exercise.kind === "build") {
      assert.equal(await button("Comprobar").isDisabled(), true);
      const tiles = page.locator(".tiles .tile");
      for (const token of line.tokens.filter((item) => item.lemmaId !== "punct")) {
        const available = await tiles.evaluateAll((buttons) => buttons.map((item) => {
          const copy = item.cloneNode(true);
          copy.querySelectorAll("rt").forEach((ruby) => ruby.remove());
          return item.disabled ? null : copy.textContent;
        }));
        const index = available.indexOf(token.surface);
        assert.notEqual(index, -1, "Falta la pieza " + token.surface);
        await tiles.nth(index).click();
      }
      await button("Comprobar").click();
    } else {
      if (exercise.kind === "listening" || (exercise.kind === "comprehension" && line)) {
        const prompt = page.locator(".listen-task");
        await button("Escuchar diálogo", prompt).click();
        await heard(prompt.locator("audio"), line.audio);
      }
      if (exercise.kind === "cloze") await page.locator(".blank").waitFor();
      assert.equal(await next.isDisabled(), true);
      if (practiced.size === 0) {
        const wrong = (exercise.answer + 1) % exercise.options.length;
        await button(exercise.options[wrong].es).click();
        const feedback = page.getByRole("status");
        await feedback.getByText(exercise.feedback.es, { exact: true }).waitFor();
        assert.equal(await next.count(), 0);
        await button("Volver a elegir").click();
        assert.equal(await next.isDisabled(), true);
      }
      await button(exercise.options[exercise.answer].es).click();
    }
    const feedback = page.getByRole("status");
    await feedback.getByText("¡Correcto!", { exact: true }).waitFor();
    await feedback.getByText(exercise.feedback.es, { exact: true }).waitFor();
    practiced.add(exercise.id);
  }

  async function checkArtwork(images) {
    for (const width of [320, 390, 640]) {
      await viewport(width);
      assert.ok(await fitViewport(), "Desbordamiento a " + width + " px");
      for (const { art, path, wide } of images) {
        const dimensions = await art.evaluate(async (img) => {
          await img.decode();
          const box = img.getBoundingClientRect();
          const style = getComputedStyle(img);
          const width = box.width - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
          const height = box.height - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
          return {
            fits: box.left >= 0 && box.right <= document.documentElement.clientWidth,
            ratio: width / height,
            outerRatio: box.width / box.height,
            intrinsicRatio: img.naturalWidth / img.naturalHeight,
          };
        });
        assert.ok(dimensions.fits, path + " se sale a " + width + " px");
        const difference = wide
          ? dimensions.outerRatio - 2
          : dimensions.ratio - dimensions.intrinsicRatio;
        assert.ok(Math.abs(difference) < 0.01, path + " cambia de proporción a " + width + " px");
      }
    }
    await viewport(390);
    panels += images.length;
  }

  async function checkSceneAudio(lines, checkPause) {
    const audio = page.locator(".story-stage > audio");
    const control = (name) => button(name, page.locator(".comic-controls"));
    if (!lines.length) {
      assert.equal(await control("Escuchar escena").count(), 0);
      return;
    }
    await audio.evaluate((element) => {
      element.dataset.finished = "[]";
      element.addEventListener("ended", () => {
        const clips = JSON.parse(element.dataset.finished);
        clips.push(element.getAttribute("src"));
        element.dataset.finished = JSON.stringify(clips);
      }, true);
    });
    await audio.evaluate((element, rate) => { element.playbackRate = rate; }, checkPause ? 0.5 : 4);
    await page.evaluate(() => window.scrollTo(0, 0));
    await control("Escuchar escena").click();
    if (checkPause) {
      await page.waitForFunction(() => document.querySelector(".story-stage > audio").currentTime > 0);
      await control("Pausar escena").click();
      await control("Reanudar escena").waitFor();
      const position = await audio.evaluate((element) => ({
        time: element.currentTime,
        paused: element.paused,
        src: element.getAttribute("src"),
      }));
      assert.ok(position.time > 0 && position.paused);
      assert.equal(position.src, lines[0].audio);
      await audio.evaluate((element) => { element.playbackRate = 4; });
      await control("Reanudar escena").click();
    }
    await control("Escuchar escena").waitFor({ timeout: 60000 });
    const clips = JSON.parse(await audio.getAttribute("data-finished"));
    assert.deepEqual(clips, lines.map((line) => line.audio));
    clips.forEach((clip) => played.add(clip));
    assert.equal(await page.locator(".scene [data-speaking=true]").count(), 0);
    if (checkPause) {
      await button("Escuchar diálogo", page.locator(".scene .dialogue").first()).click();
      await heard(audio, lines[0].audio);
    }
  }

  async function readingStep(lesson, blocks, checkPause) {
    await page.getByRole("heading", { name: lesson.title.es, exact: true }).waitFor();
    assert.equal(await page.locator(".word-card, dialog.key-panel").count(), 0);
    assert.equal(await blocksOnPage().count(), blocks.length);
    const images = [];
    const lines = [];
    for (const [index, block] of blocks.entries()) {
      const comic = blocksOnPage().nth(index);
      if (block.kind === "panel") {
        if (hasImage(block.image)) {
          const art = comic.getByRole("img", { name: block.alt.es, exact: true });
          assert.equal(await art.getAttribute("src"), block.image);
          images.push({ art, path: block.image, wide: block.fit === "wide" });
        } else {
          await comic.getByText(block.alt.es, { exact: true }).waitFor();
        }
      } else if (block.kind === "caption") {
        await comic.getByText(block.text.es, { exact: true }).waitFor();
      } else if (block.kind === "intro") {
        const words = block.wordIds.filter((id) => lesson.cards.includes(id));
        assert.equal(await comic.locator(".comic-term").count(), words.length);
        for (const [n, id] of words.entries()) {
          const word = wordFor(lesson, id);
          const term = comic.locator(".comic-term").nth(n);
          const detail = term.locator(".comic-term-word");
          await detail.getByText(word.meaning.es, { exact: true }).waitFor();
          if (word.audio) {
            const audio = term.locator("audio");
            assert.ok(await audio.evaluate((element) => element.paused));
            await button("Escuchar palabra", term).click();
            await heard(audio, word.audio);
          }
          if (word.kanji.length && !inspectedWord) {
            await detail.click();
            const dialog = page.getByRole("dialog", { name: "Ficha de palabra" });
            await dialog.getByText(word.meaning.es, { exact: true }).waitFor();
            await button("Cerrar ficha", dialog).click();
            inspectedWord = true;
          }
        }
        for (const id of block.grammarIds) {
          const grammar = lesson.grammar.find((item) => item.id === id);
          const note = comic.locator(".comic-grammar").filter({ hasText: grammar.title.es });
          await note.getByText(grammar.pattern, { exact: true }).waitFor();
          await note.getByText(grammar.brief.es, { exact: true }).waitFor();
          assert.equal(await note.locator("details").getAttribute("open"), null);
          await note.locator("summary").click();
          await note.getByText(grammar.casual.es, { exact: false }).waitFor();
          await note.getByText(grammar.formal.es, { exact: false }).waitFor();
          if (grammar.anime) await note.getByText(grammar.anime.es, { exact: true }).waitFor();
          await note.locator("summary").click();
        }
      } else if (block.kind === "dialogue") {
        const dialogue = comic.locator(".dialogue");
        assert.equal(await dialogue.count(), block.lineIds.length);
        for (const [n, id] of block.lineIds.entries()) {
          const line = lesson.story.find((item) => item.id === id);
          lines.push(line);
          const panel = dialogue.nth(n);
          await panel.locator(".speaker").getByText(line.speaker, { exact: true }).waitFor();
          const portrait = panel.locator(".speaker img");
          if (hasImage(line.portrait)) {
            assert.equal(await portrait.getAttribute("src"), line.portrait);
            await portrait.evaluate((image) => image.decode());
          } else {
            await panel.locator(".speaker img, .portrait-fallback").waitFor();
          }
          if (hasImage(line.panel)) {
            const art = panel.locator(".comic-art.beat");
            assert.equal(await art.getAttribute("src"), line.panel);
            images.push({ art, path: line.panel, wide: false });
          } else if (line.monster) {
            await panel.locator(".nanashi img, .nanashi-fallback").waitFor();
          }
          await panel.locator("summary").click();
          await panel.getByText(line.translation.es, { exact: true }).waitFor();
          await panel.locator("summary").click();
        }
      }
    }
    await checkArtwork(images);
    await checkSceneAudio(lines, checkPause);
  }

  async function resumeReading(chapter, lesson) {
    await page.getByRole("heading", { name: lesson.title.es, exact: true }).waitFor();
    const anchor = blocksOnPage().nth(2);
    const anchorId = await anchor.getAttribute("id");
    const atAnchor = () => page.waitForFunction((id) => {
      const element = document.getElementById(id);
      if (!element) return false;
      const top = element.getBoundingClientRect().top;
      const margin = parseFloat(getComputedStyle(element).scrollMarginTop);
      return scrollY > 0 && top >= 0 && Math.abs(top - margin) < 80;
    }, anchorId);
    await anchor.evaluate((element) => element.scrollIntoView());
    await atAnchor();
    await button("Volver al camino").click();
    await reopen();
    await checkPath(1);
    await button("Retomar capítulo", chapter()).click();
    await page.getByRole("heading", { name: lesson.title.es, exact: true }).waitFor();
    await atAnchor();
  }

  async function reviewCards(count, start = "Repasar") {
    await button(start).click();
    for (let i = 0; i < count; i++) {
      await button("Mostrar respuesta").waitFor();
      const audio = page.locator(".paper audio");
      await heard(audio, await audio.getAttribute("src"));
      await button("Mostrar respuesta").click();
      await button("Bien").click();
      deckClips++;
    }
    await page.getByRole("heading", { name: "¡Repaso completo!" }).waitFor();
  }

  const sections = page.locator(".arc");
  assert.equal(await sections.count(), chapters.length);
  for (const [index, chapter] of chapters.entries()) {
    const section = sections.nth(index);
    const banner = section.locator(".arc-banner");
    await banner.getByRole("heading", { name: chapter.title.es, exact: true }).waitFor();
    assert.ok((await banner.getAttribute("style")).includes(chapter.cover));
    const titles = chapter.lessons.map((id) => lessons.find((lesson) => lesson.id === id).title.es);
    assert.deepEqual(await section.locator(".route-row h2").allInnerTexts(), titles);
  }
  assert.equal(await page.locator(".route-row.episode").count(), lessons.filter((lesson) => lesson.kind === "episode").length);
  assert.equal(await button("Abrir capítulo").count(), 1);
  await checkPath(0);
  await checkDeck(0, 0);

  const unlocked = new Set();
  const due = new Set();
  let completed = 0;
  for (const [chapterIndex, chapter] of chapters.entries()) {
    const section = () => page.locator(".arc").nth(chapterIndex);
    await button("Abrir capítulo", section()).click();
    for (const [sessionIndex, id] of chapter.lessons.entries()) {
      const lesson = lessons.find((item) => item.id === id);
      const steps = sessionSteps(lesson);
      if (completed === 1) await resumeReading(section, lesson);
      for (const [index, step] of steps.entries()) {
        const last = index === steps.length - 1;
        assert.equal(await page.locator(".guided .player-header strong").innerText(), "Sesión " + String(sessionIndex + 1).padStart(2, "0"));
        assert.equal(await page.locator(".guided .player-header small").innerText(), (index + 1) + " / " + steps.length);
        if (Array.isArray(step)) {
          await readingStep(lesson, step, completed === 0 && index === 0);
        } else {
          if (completed === 1 && index === 1) {
            await button("Volver al camino").click();
            await reopen();
            await button("Retomar capítulo", section()).click();
          }
          await exerciseStep(lesson, step, last);
        }
        await button(last ? "Terminar sesión" : "Continuar").click();
      }
      completed++;
      await page.getByRole("heading", { name: "¡Misión cumplida!" }).waitFor();
      const earned = lesson.cards.filter(id => !unlocked.has(id));
      earned.forEach(id => { unlocked.add(id); due.add(id); });
      const lastInChapter = sessionIndex + 1 === chapter.lessons.length;
      const outcome = earned.length
        ? earned.length + (earned.length === 1 ? " palabra nueva en tu mazo" : " palabras nuevas en tu mazo")
        : lastInChapter ? "Terminaste el capítulo." : "Terminaste esta parte del capítulo.";
      await page.getByText(outcome, { exact: true }).waitFor();
      if (completed === 1) {
        await reviewCards(earned.length, "Repasar palabras nuevas");
        earned.forEach(id => due.delete(id));
        assert.equal(await button("Seguir leyendo").count(), 1);
        await reopen();
        await checkPath(completed);
        await checkDeck(unlocked.size, due.size);
        await button("Repetir lección", section()).click();
        await page.getByRole("heading", { name: lesson.title.es, exact: true }).waitFor();
        await button("Volver al camino").click();
        await button("Retomar capítulo", section()).click();
      } else if (lastInChapter) {
        await reopen();
        await checkPath(completed);
        await checkDeck(unlocked.size, due.size);
        if (chapterIndex === 0) {
          await reviewCards(due.size);
          due.clear();
          await reopen();
          await checkDeck(unlocked.size, due.size);
        }
      } else if (sessionIndex === chapter.lessons.length - 2) {
        await button("Volver al camino").first().click();
        await checkPath(completed);
        await checkDeck(unlocked.size, due.size);
        await button("Retomar capítulo", section()).click();
      } else {
        await button("Seguir leyendo").click();
      }
    }
  }

  const allCards = lessons.flatMap((lesson) => lesson.cards.map((id) => wordFor(lesson, id)));
  const allLines = lessons.flatMap((lesson) => lesson.story);
  assert.deepEqual(played, new Set([...allLines.map((line) => line.audio), ...allCards.map((word) => word.audio)]));
  assert.deepEqual(practiced, new Set(lessons.flatMap((lesson) => lesson.exercises.map((exercise) => exercise.id))));
  assert.equal(await button("Volver a leer capítulo").count(), chapters.length);
  assert.ok(inspectedWord);
  assert.ok(panels > 0);
  assert.deepEqual(errors, []);
  console.log(
    "Lectura móvil sin conexión: " + chapters.length + " capítulos, " + completed +
      " sesiones, " + panels + " viñetas, " + played.size + " audios, " +
      practiced.size + " ejercicios y " + deckClips + " tarjetas repasadas.",
  );
} finally {
  await browser.close();
}
