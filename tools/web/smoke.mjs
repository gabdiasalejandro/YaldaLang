import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:4173";
const lessons = JSON.parse(
  await readFile(
    new URL("../../generated/lessons.json", import.meta.url),
    "utf8",
  ),
);
const arcs = JSON.parse(
  await readFile(new URL("../../generated/arcs.json", import.meta.url), "utf8"),
);
// Illustrations may still be on their way; the app must fall back for the missing ones.
const drawn = (path) => !!path && existsSync(new URL("../../apps/web/dist" + path, import.meta.url));
const isEpisode = (lesson) => lesson.kind === "episode";
const stepCount = (lesson) =>
  3 + lesson.exercises.length + (isEpisode(lesson) ? 0 : lesson.cards.length + lesson.grammar.length);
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
  const button = (name) => page.getByRole("button", { name, exact: true });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  assert.equal(await button("Repasar").isDisabled(), true);
  // The path is grouped by arc, each with its banner and its lessons in course order.
  const arcSections = page.locator(".arc");
  const shownArcs = arcs.filter((arc) => arc.lessons.some((id) => lessons.some((l) => l.id === id)));
  assert.equal(await arcSections.count(), shownArcs.length);
  for (const [n, arc] of shownArcs.entries()) {
    const section = arcSections.nth(n);
    await section.locator(".arc-banner h2").getByText(arc.title.es, { exact: true }).waitFor();
    assert.ok((await section.locator(".arc-banner").getAttribute("style")).includes(arc.cover));
    const titles = await section.locator(".route-row h2").allInnerTexts();
    const expected = arc.lessons.map((id) => lessons.find((l) => l.id === id)?.title.es).filter(Boolean);
    assert.deepEqual(titles.slice(0, expected.length), expected);
  }
  assert.equal(await page.locator(".route-row.episode").count(), lessons.filter(isEpisode).length);
  let panelBeats = 0;
  let deckClips = 0;
  const played = new Set();
  const practiced = new Set();
  const portraits = new Set();
  const lessonButtons = () => page.locator(".route button.primary, .route button.ghost-button");
  async function heard() {
    await page.waitForFunction(() =>
      [...document.querySelectorAll("audio")].some((a) => a.currentTime > 0),
    );
    played.add(
      await page.evaluate(() =>
        [...document.querySelectorAll("audio")].find((a) => a.currentTime > 0)?.getAttribute("src"),
      ),
    );
    await page.evaluate(() =>
      document.querySelectorAll("audio").forEach((a) => {
        a.pause();
        a.currentTime = 0;
      }),
    );
  }
  async function playAudio(scope = page) {
    await scope.getByRole("button", { name: "Escuchar diálogo" }).first().click();
    await heard();
  }
  async function continueStep() {
    const finish = button("Completar lección");
    await ((await finish.count()) ? finish : button("Continuar")).click();
  }
  async function practice(lesson, after) {
    for (const exercise of lesson.exercises.filter((item) => item.after === after)) {
      await page.getByRole("heading", { name: exercise.prompt.es }).waitFor();
      if (exercise.kind === "build") {
        const line = lesson.story.find((l) => l.id === exercise.lineId);
        assert.equal(await button("Comprobar").isDisabled(), true);
        for (const token of line.tokens.filter((t) => t.lemmaId !== "punct")) {
          const tiles = await page.locator(".tiles .tile").evaluateAll((buttons) =>
            buttons.map((b) => {
              const copy = b.cloneNode(true);
              copy.querySelectorAll("rt").forEach((rt) => rt.remove());
              return { text: copy.textContent, disabled: b.disabled };
            }),
          );
          const n = tiles.findIndex((t) => !t.disabled && t.text === token.surface);
          assert.notEqual(n, -1, "tile " + token.surface);
          await page.locator(".tiles .tile").nth(n).click();
        }
        await button("Comprobar").click();
      } else {
        if (exercise.kind === "listening") await playAudio();
        if (exercise.kind === "cloze") await page.locator(".blank").waitFor();
        if (practiced.size === 0) {
          assert.equal(await button("Continuar").isDisabled(), true);
          const wrong = (exercise.answer + 1) % exercise.options.length;
          await button(exercise.options[wrong].es).click();
          const feedback = page.getByRole("status");
          await feedback.waitFor();
          assert.ok((await feedback.innerText()).includes(exercise.feedback.es));
          assert.equal(await button("Continuar").count(), 0);
          await button("Volver a elegir").click();
          await page.getByRole("heading", { name: exercise.prompt.es }).waitFor();
        }
        await button(exercise.options[exercise.answer].es).click();
      }
      await page.getByText("¡Correcto!", { exact: true }).waitFor();
      practiced.add(exercise.id);
      await continueStep();
    }
  }
  async function playLesson(lesson) {
    await page.getByRole("heading", { name: lesson.title.es }).waitFor();
    await page.getByText(lesson.goal.es, { exact: true }).last().waitFor();
    // A regular lesson keeps every section; an episode drops word cards and grammar.
    assert.equal(await page.locator(".player-header small").innerText(), "1 / " + stepCount(lesson));
    await button("Continuar").click();
    if (isEpisode(lesson)) {
      await page.getByRole("heading", { name: "Escucha la escena" }).waitFor();
      assert.equal(await page.locator(".word-card").count(), 0);
    }
    for (const id of isEpisode(lesson) ? [] : lesson.cards) {
      const word = lesson.vocab.find((w) => w.id === id);
      await page.getByRole("heading", { name: "Palabra nueva" }).waitFor();
      await page.locator(".word-meaning").getByText(word.meaning.es, { exact: true }).waitFor();
      await heard(); // the word plays on its own when the card appears
      if (word.kanji.length && id === lessons[0].cards[0]) {
        await button("Ver ficha del kanji").click();
        await page.getByRole("dialog").waitFor();
        await button("Cerrar ficha").click();
      }
      await button("Continuar").click();
      await practice(lesson, "word:" + id);
    }
    await page.getByRole("heading", { name: "Escucha la escena" }).waitFor();
    assert.equal(await page.locator(".scene .dialogue").count(), lesson.story.length);
    if (lesson.scene) {
      assert.ok((await page.locator(".story-stage").getAttribute("style")).includes(lesson.scene));
    }
    for (const [n, line] of lesson.story.entries()) {
      const panel = page.locator(".scene .dialogue").nth(n);
      const shown = await panel.locator(".speaker img").evaluate(async (image) => {
        await image.decode().catch(() => undefined);
        return image.naturalWidth ? image.getAttribute("src") : null;
      });
      assert.ok(shown, "portrait " + line.portrait);
      if (drawn(line.portrait)) assert.equal(shown, line.portrait);
      portraits.add(line.portrait);
      if (line.monster) {
        await panel.locator(".nanashi img, .nanashi-fallback").waitFor();
      }
      const beat = drawn(line.panel);
      if (beat) await panel.locator(".panel-beat").waitFor();
      await playAudio(panel);
      if (beat) {
        // Playing the peak line opens its full-screen key panel; continuing returns to the scene.
        const keyPanel = page.locator("dialog.key-panel");
        await keyPanel.waitFor();
        assert.ok(await keyPanel.locator("img").evaluate((img) => img.decode().then(() => img.naturalWidth > 0)));
        await button("Seguir la escena").click();
        await keyPanel.waitFor({ state: "detached" });
        panelBeats++;
      } else {
        assert.equal(await panel.locator(".panel-beat").count(), 0);
      }
      await panel.locator("summary").click();
      await panel.getByText(line.translation.es, { exact: true }).waitFor();
    }
    await button("Continuar").click();
    await practice(lesson, "scene");
    for (const rule of isEpisode(lesson) ? [] : lesson.grammar) {
      await page.getByText(rule.pattern, { exact: true }).waitFor();
      await page.getByText(rule.casual.es, { exact: true }).waitFor();
      await page.getByText(rule.formal.es, { exact: true }).waitFor();
      if (rule.anime) await page.getByText(rule.anime.es, { exact: true }).waitFor();
      await button("Continuar").click();
    }
    await practice(lesson, "practice");
    await page.getByRole("heading", { name: "Lee la escena" }).waitFor();
    assert.equal(await page.locator(".final-reading details").count(), lesson.reading.length);
    await continueStep();
    await practice(lesson, "reading");
    await page.getByRole("heading", { name: "¡Misión cumplida!" }).waitFor();
  }
  async function reopen() {
    await page.close();
    page = await context.newPage();
    await page.goto(url);
    await page.locator(".arcs").waitFor();
  }
  for (const [i, lesson] of lessons.entries()) {
    // Only the current lesson can be started; later ones stay locked.
    // Progress loads from IndexedDB after the path first renders, so wait for it to settle.
    const locked = lessons.length - i - 1;
    await page
      .waitForFunction((n) => document.querySelectorAll(".route-row.locked").length === n, locked, { timeout: 5000 })
      .catch(() => undefined);
    assert.equal(await page.locator(".route-row.locked").count(), locked);
    await button("Empezar lección").click();
    await playLesson(lesson);
    await reopen();
    if (i === 0) {
      const cards = lesson.cards.length;
      await page.getByText(cards + " repasos pendientes", { exact: true }).waitFor();
      await button("Repasar").click();
      for (let n = 0; n < cards; n++) {
        // Each flashcard plays its word on its own and keeps a button to replay it.
        assert.equal(await page.locator(".paper audio").count(), 1);
        await page.locator(".paper").getByRole("button", { name: "Escuchar palabra" }).waitFor();
        await heard();
        deckClips++;
        await button("Mostrar respuesta").click();
        await button("Bien").click();
      }
      await page.getByRole("heading", { name: "¡Repaso completo!" }).waitFor();
      await reopen();
      await page.getByText("0 repasos pendientes", { exact: true }).waitFor();
    }
  }
  assert.equal(await lessonButtons().count(), lessons.length);
  const allLines = lessons.flatMap((l) => l.story);
  const allCards = lessons.flatMap((l) => l.cards.map((id) => l.vocab.find((w) => w.id === id)));
  assert.deepEqual(played, new Set([...allLines.map((l) => l.audio), ...allCards.map((w) => w.audio)]));
  assert.deepEqual(portraits, new Set(allLines.map((line) => line.portrait)));
  assert.deepEqual(practiced, new Set(lessons.flatMap((l) => l.exercises.map((e) => e.id))));
  await button("Flashcards").click();
  assert.equal(await page.locator(".word-list button").count(), allCards.length);
  assert.equal(deckClips, lessons[0].cards.length);
  assert.equal(panelBeats, lessons.flatMap((l) => l.story).filter((line) => drawn(line.panel)).length);
  assert.ok(panelBeats > 0 || !lessons.some((l) => l.story.some((line) => line.panel)), "no key panel was shown");
  assert.deepEqual(errors, []);
  console.log(
    "Offline mobile course: " + lessons.length + " lessons, " + played.size + " audio clips, " +
      practiced.size + " exercises, " + allCards.length + " cards, " + arcs.length + " arcs and " +
      panelBeats + " key panels passed.",
  );
} finally {
  await browser.close();
}
