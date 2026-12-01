/**
 * Offline walkthrough of the built app (`pnpm build`, `pnpm preview`, then `pnpm test:offline`).
 * Path → Tokyo chapter 1 (recap, every lesson's prep → scene → questions, closing, evaluation)
 * → deck with earned words and grammar → a grammar review → a Flashcards round in one practice
 * mode, remembered after a reload → switch to the fantasy story → the
 * fantasy legend, when one is compiled (Historias → preparation → story-mode reading with its word
 * bubble, one sentence's translation and the player → questions) → the
 * German and Russian fantasy chapters, whose words are shown with spaces between them.
 * Answers come from the compiled chapters, so the walk is deterministic. Set SHOTS=<dir> to
 * save screenshots of each stage.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const url = process.env.PREVIEW_URL ?? "http://localhost:4173";
const shots = process.env.SHOTS;
const json = async (path) => JSON.parse(await readFile(new URL("../../generated/" + path, import.meta.url), "utf8"));
const stories = await json("stories/index.json");
const tokyo = (await json("stories/tokyo/ja/chapters.json"))[0];
const fantasyChapters = await json("stories/fantasy/ja/chapters.json");
const fantasy = fantasyChapters[0];
// Lore stories are optional: without a compiled `lore.json` the legend step is skipped.
const fantasyLore = await json("stories/fantasy/ja/lore.json").catch(() => []);
const language = await json("content/ja/language.json");
assert.ok(tokyo && fantasy, "Tokyo and fantasy chapter 1 are compiled");
const words = new Map(language.words.map((word) => [word.id, word]));
const grammar = new Map(language.grammar.map((point) => [point.id, point]));
// Ids are unique per story × language; the walk answers grammar items and Tokyo's exercises.
const exercises = new Map([
  ...language.grammar.flatMap((point) => [...(point.conceptChecks ?? []), ...(point.drills ?? [])]),
  ...tokyo.lessons.flatMap((lesson) => lesson.questions),
  ...tokyo.closing.evaluation,
  ...fantasyLore.flatMap((lore) => lore.questions),
  // Forms cards show each example as a cloze whose id is `<rule id>#<example index>`.
  ...(language.forms ?? []).flatMap((rule) => rule.examples.map((example, i) =>
    ({ id: `${rule.id}#${i}`, kind: "cloze", options: example.options, answer: example.answer }))),
].map((exercise) => [exercise.id, exercise]));

let failurePage;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
  });
  const errors = [];
  const page = await context.newPage();
  failurePage = page;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  let shot = 0;
  const snap = async (name) => {
    if (!shots) return;
    // Let images load and entry animations settle before capturing.
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/${String(++shot).padStart(2, "0")}-${name}.png` });
  };
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.locator(".arcs").waitFor();
  assert.equal(await page.locator(".page-title").innerText(), stories.find((story) => story.id === "tokyo").title.es);
  // Each node says what it teaches: its grammar title and a preview of its new words.
  const firstGrammar = grammar.get(tokyo.lessons[0].prep.grammar[0]).title.es;
  await page.locator(".grammar-chips li", { hasText: firstGrammar }).first().waitFor();
  assert.ok(await fits(), "the path fits the phone width");
  await snap("path");

  /** Answers the visible exercise correctly (or wrongly when asked) and continues. */
  async function answer({ wrong = false } = {}) {
    const section = page.locator(".exercise").last();
    const exercise = exercises.get(await section.getAttribute("data-exercise"));
    assert.ok(exercise, "the exercise is known");
    if (exercise.kind === "build") {
      const target = exercise.sentence.tokens.filter((token) => token.lemmaId !== "punct").map((token) => token.surface);
      for (const surface of wrong ? [...target].reverse() : target) {
        await section.locator(".tiles .tile:enabled", { hasText: surface }).filter({ hasText: new RegExp(`^${surface}$`) }).first().click();
      }
      await button("Comprobar", section).click();
    } else {
      const options = exercise.options.map((option) => (typeof option === "string" ? option : option.es));
      const index = wrong ? (exercise.answer + 1) % options.length : exercise.answer;
      await button(options[index], section).click();
    }
    await section.locator(".feedback").waitFor();
    return section;
  }
  async function readLines(doneLabel) {
    await page.locator(".vn-box").waitFor();
    let lines = 0;
    while (await button("Siguiente línea").count()) {
      // Taps on the text box advance the dialogue too.
      if (lines % 2) await page.locator(".vn-speaker").click();
      else await button("Siguiente línea").click();
      lines++;
    }
    await button(doneLabel).click();
    return lines + 1;
  }

  /** Expected number of preparation cards: one per new word, then each grammar point in pieces. */
  const prepCardCount = (lesson, points) =>
    lesson.prep.vocab.length +
    lesson.prep.grammar.reduce((sum, id) => {
      const point = points.get(id);
      return sum + 2 + (point.explanationBlocks?.length ?? 0) + (point.notes?.length ? 1 : 0) + (point.conceptChecks?.length ?? 0);
    }, 0);
  /**
   * Passes a lesson's preparation cards one by one: the new words come first, then the grammar.
   * With `checks`, it also goes back once and answers a concept check wrongly and then rightly.
   */
  async function walkPrep(lesson, checks) {
    const deck = page.locator(".prep-deck");
    assert.equal(await deck.locator(".prep-dots li").count(), prepCardCount(lesson, grammar), "one dot per preparation card");
    if (checks) {
      await deck.locator(".word-card").waitFor();
      assert.ok(await fits(), "the preparation cards fit the phone width");
      await snap("prep-word");
      await button("Siguiente", deck).click();
      await button("Tarjeta anterior", deck).click();
      await deck.locator(".word-card").waitFor();
    }
    const firstCheck = grammar.get(lesson.prep.grammar[0]).conceptChecks?.[0];
    let checked = false;
    let tableChecked = false;
    while (await button("Siguiente", deck).count()) {
      if (checks && !tableChecked && await deck.locator(".explanation-table").count()) {
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 844 });
          assert.ok(await fits(), `preparation table fits ${width}px`);
          await snap(`table-ja-${width}`);
        }
        tableChecked = true;
      }
      const section = firstCheck && deck.locator(`[data-exercise="${firstCheck.id}"]`);
      if (checks && section && !checked && (await section.count())) {
        // A concept check gives feedback and lets the viewer try again.
        await button(firstCheck.options[(firstCheck.answer + 1) % firstCheck.options.length].es, section).click();
        await button("Volver a elegir", section).click();
        await button(firstCheck.options[firstCheck.answer].es, section).click();
        await section.getByText("¡Correcto!").waitFor();
        await snap("prep-check");
        checked = true;
      }
      if (checks && !checked && (await deck.locator(".grammar-point label", { hasText: "Patrón" }).count())) await snap("prep-grammar");
      await button("Siguiente", deck).click();
    }
    if (checks && firstCheck) assert.ok(checked, "the concept check was answered on its own card");
    await button("Ir a la escena", deck).click();
  }

  await button("Abrir capítulo").first().click();
  if (tokyo.recap?.length) {
    await page.getByText("Antes, en Cazadores de Tokio…").waitFor();
    await snap("recap");
    assert.equal(await readLines("Continuar"), tokyo.recap.length);
  }
  for (const [n, lesson] of tokyo.lessons.entries()) {
    await page.locator(".prep").waitFor();
    await walkPrep(lesson, n === 0);
    if (lesson.scene.panel) {
      await page.locator(".scene-open .art").waitFor();
      if (n === 0) await snap("panel");
      await button("Empezar escena").click();
    }
    if (n === 0) await snap("scene");
    assert.equal(await readLines("Ir a las preguntas"), lesson.scene.lines.length);
    for (const [q] of lesson.questions.entries()) {
      const section = await answer({ wrong: n === 0 && q === 0 });
      if (n === 0 && q === 0) {
        await button("Volver a elegir", section).click();
        await answer();
        await snap("question");
      }
      await button("Continuar", section).click();
    }
    await page.getByText("Lección completada").waitFor();
    await button("Continuar").click();
  }
  await page.locator(".closing").waitFor();
  assert.equal(await page.locator(".prose-paragraph").count(), tokyo.closing.prose.length);
  await snap("closing");
  await button("Ir a la evaluación").click();
  // The latest answer per point decides what to review, so the last question is the one missed.
  const last = tokyo.closing.evaluation.length - 1;
  const missed = tokyo.closing.evaluation[last];
  for (const [i] of tokyo.closing.evaluation.entries()) {
    // A wrong answer never blocks: the evaluation goes on.
    const section = await answer({ wrong: i === last });
    if (i === last) await snap("evaluation");
    await button("Continuar", section).click();
  }
  await page.getByText("Capítulo terminado").waitFor();
  for (const id of missed.grammarIds) {
    await page.locator(".review-points li", { hasText: grammar.get(id).title.es }).waitFor();
  }
  await snap("summary");
  await button("Volver al camino", page.locator(".done")).click();
  await page.locator(".review-chip").waitFor();
  // Completed lessons carry a small stamp in their card's corner; their node keeps its number.
  for (const n of tokyo.lessons.keys()) {
    await page.getByRole("img", { name: `Lección ${String(n + 1).padStart(2, "0")} completada` }).first().waitFor();
  }
  assert.equal(await page.locator(".node .glyph").count() - (await page.locator(".closing-node .node .glyph").count()), 0, "no check glyph on lesson nodes");
  await page.locator(".done-stamp").first().scrollIntoViewIfNeeded();
  await snap("path-done");

  // The deck holds the earned words and grammar cards.
  await button("Flashcards").click();
  const earnedWord = words.get(tokyo.lessons[0].prep.cards[0]);
  await page.locator(".word-list button", { hasText: earnedWord.meaning.es }).first().waitFor();
  for (const id of tokyo.lessons.flatMap((lesson) => lesson.prep.grammar)) {
    await page.locator(".grammar-list li", { hasText: grammar.get(id).title.es }).waitFor();
  }
  await snap("deck");

  const reviewEvents = () => page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open("yaldalang-progress");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction("events").objectStore("events").getAll();
      read.onsuccess = () => { db.close(); resolve(read.result.filter(event => event.type === "card-reviewed").length); };
      read.onerror = () => { db.close(); reject(read.error); };
    };
  }));

  // A review round until a grammar card shows its drill.
  await button("Repasar").first().click();
  let grammarReviews = 0;
  for (let guard = 0; guard < 80 && !grammarReviews; guard++) {
    await page.locator(".review-step").waitFor();
    if (await page.getByText("Tarjeta de gramática").count()) {
      assert.equal(await page.locator(".grammar-consult").count(), 0, "explanation hidden before answering");
      const before = await reviewEvents();
      const section = await answer({ wrong: true });
      const consult = page.locator(".grammar-consult");
      await consult.waitFor();
      assert.equal(await consult.getAttribute("open"), null, "consultation starts closed");
      await consult.locator("summary").click();
      await consult.locator("table").first().waitFor();
      await snap("grammar-review");
      await consult.locator("summary").click();
      await consult.locator("summary").click();
      assert.equal(await reviewEvents(), before + 1, "consulting does not record extra reviews");
      await button("Continuar", section).click();
      grammarReviews++;
    } else if (await page.getByText("Tarjeta de formas").count()) {
      const step = await page.locator(".review-step").innerText();
      await button("Continuar", await answer()).click();
      await page.waitForFunction((before) => document.querySelector(".review-step")?.textContent !== before, step);
    } else {
      const step = await page.locator(".review-step").innerText();
      await button("Mostrar respuesta").click();
      await button("Bien").click();
      await page.waitForFunction((before) => document.querySelector(".review-step")?.textContent !== before, step);
    }
  }
  assert.equal(grammarReviews, 1, "a grammar card was reviewed through its drill");
  await button("Volver al camino", page.locator(".player-header")).click();

  // Flashcards practises one mode (forms first when the deck has them) and remembers it.
  await button("Flashcards").click();
  const modes = page.locator(".practice-modes button");
  await modes.first().waitFor();
  assert.equal(await modes.count(), 4, "four practice modes");
  const modeLabels = { forms: "Tarjeta de formas", grammar: "Tarjeta de gramática", vocab: "Recuerda la lectura y el significado" };
  let chosen;
  for (const mode of ["forms", "grammar", "vocab"]) {
    if (await page.locator(`.practice-modes button[data-mode="${mode}"]:enabled`).count()) {
      chosen = mode;
      break;
    }
  }
  if (chosen) {
    const modeButton = page.locator(`.practice-modes button[data-mode="${chosen}"]`);
    await modeButton.click();
    assert.equal(await modeButton.getAttribute("aria-pressed"), "true", "the chosen mode is selected");
    await snap("practice-modes");
    // The mode is saved asynchronously; reload only once IndexedDB holds it.
    await page.waitForFunction((mode) => new Promise((resolve) => {
      const open = indexedDB.open("yaldalang-progress");
      open.onsuccess = () => {
        const get = open.result.transaction("metadata").objectStore("metadata").get("settings:practice-mode");
        get.onsuccess = () => { open.result.close(); resolve(get.result === mode); };
        get.onerror = () => { open.result.close(); resolve(false); };
      };
      open.onerror = () => resolve(false);
    }), chosen);
    await page.reload();
    await button("Flashcards").click();
    await page.locator(`.practice-modes button[data-mode="${chosen}"][aria-pressed="true"]`).waitFor();
    await page.locator(".panel .amber-button").click();
    await page.locator(".review-step").waitFor();
    await page.getByText(modeLabels[chosen]).first().waitFor();
    await button("Volver al camino", page.locator(".player-header")).click();
    await button("Flashcards").click();
    await page.locator('.practice-modes button[data-mode="mixed"]').click();
    await button("Camino").click();
  }

  // Switching story keeps the deck and opens the other story's chapter.
  await button("Ajustes").click();
  await button(stories.find((story) => story.id === "fantasy").title.es).click();
  await snap("settings");
  await button("Camino").click();
  await page.locator(".page-title", { hasText: stories.find((story) => story.id === "fantasy").title.es }).waitFor();
  await button("Abrir capítulo").first().click();
  await page.locator(".player-title", { hasText: fantasy.title.es }).waitFor();
  assert.ok(await fits(), "the player fits the phone width");
  await snap("fantasy");

  // German and Russian separate words with spaces and keep punctuation attached (the pack's rule,
  // mirrored here as the oracle). A new word's example card shows it.
  const noSpaceBefore = new Set(".,!?;:…)»“%");
  const noSpaceAfter = new Set("(«„");
  const join = (tokens) =>
    tokens
      .map((token, i) =>
        (i > 0 && !noSpaceBefore.has(token.surface[0]) && !noSpaceAfter.has(tokens[i - 1].surface.at(-1)) ? " " : "") + token.surface)
      .join("");
  await button("Volver al camino", page.locator(".player-header")).click();

  // A legend: a special node after its chapter, and the Historias tab, where nothing is locked.
  // Review stories (`kind: "story"`) are listed in Historias only, never in the path.
  const legends = fantasyLore.filter((lore) => (lore.kind ?? "legend") === "legend");
  for (const review of fantasyLore.filter((lore) => lore.kind === "story")) {
    assert.equal(await page.locator(".lore-node", { hasText: review.title.es }).count(), 0, "review stories stay out of the path");
  }
  if (legends.length) {
    const legend = legends[0];
    if (legend.after <= fantasyChapters.length) {
      await page.locator(".lore-node", { hasText: legend.title.es }).waitFor();
    }
    await button("Historias").click();
    assert.equal(await page.locator(".library-entry").count(), fantasyLore.length, "every legend and review story is listed");
    const entry = page.locator(".library-entry", { hasText: legend.title.es });
    await entry.getByText(`Recomendada después del cap. ${legend.after}`).waitFor();
    assert.ok(await fits(), "Historias fits the phone width");
    await snap("stories");
    // Filters only narrow the list: nothing read yet, so «Leídas» is empty.
    await button("Leídas").click();
    assert.equal(await page.locator(".library-entry").count(), 0, "nothing read yet");
    await snap("stories-read-empty");
    await button("Todas").click();
    await entry.click();
    await page.locator(".player-title", { hasText: legend.title.es }).waitFor();
    if (legend.prep.vocab.length) {
      assert.equal(await page.locator(".prep-dots li").count(), legend.prep.vocab.length, "one card per new word");
      await button("Saltar a la lectura").waitFor();
      for (let i = 1; i < legend.prep.vocab.length; i++) await button("Siguiente", page.locator(".prep-deck")).click();
      await button("Ir a la lectura").click();
    }
    await page.locator(".lore-section").first().waitFor();
    assert.equal(await page.locator(".lore-section").count(), legend.sections.length, "one block per section");
    // Story mode: the sentences flow as paragraphs, with no per-line audio and no full translation.
    const sentences = legend.sections.flatMap((section) => section.lines.filter((line) => line.tokens));
    assert.equal(await page.locator(".story-sentence").count(), sentences.length, "one run of text per sentence");
    assert.equal(await page.locator(".lore-reading .translation, .lore-reading .audio").count(), 0, "no per-line audio or full translation");
    if (legend.sections.every((section) => section.audio && section.timings)) {
      await button("Reproducir", page.locator(".story-player")).waitFor();
    }
    assert.ok(await fits(), "the legend fits the phone width");
    await snap("lore");
    // A word opens its bubble (reading, meaning, audio, sheet); a long press shows one translation.
    const first = page.locator(".story-sentence").first();
    const known = sentences[0].tokens.find((token) => words.get(token.lemmaId) && words.get(token.lemmaId).kind !== "name");
    if (known) {
      await first.getByRole("button").filter({ hasText: known.surface }).first().click();
      // A hidden reading aid is revealed on the first tap; the second opens the bubble.
      if (!(await page.locator(".story-bubble").count())) await first.getByRole("button").filter({ hasText: known.surface }).first().click();
      const bubble = page.locator(".story-bubble");
      await bubble.getByText(words.get(known.lemmaId).meaning.es, { exact: true }).waitFor();
      await button("Ver ficha", bubble).waitFor();
      await snap("lore-word");
      await page.keyboard.press("Escape");
      await bubble.waitFor({ state: "detached" });
    }
    await first.dispatchEvent("contextmenu");
    await page.locator(".story-bubble").getByText(sentences[0].translation.es, { exact: true }).waitFor();
    await snap("lore-translation");
    await page.keyboard.press("Escape");
    await button("Ir a las preguntas").click();
    for (const _ of legend.questions) await button("Continuar", await answer()).click();
    await page.getByText("Leyenda leída").waitFor();
    await button("Continuar").click();
    await entry.getByText("Leída", { exact: true }).waitFor();
    await button("Camino").click();
  }

  for (const lang of ["de", "ru"]) {
    const studied = await json(`content/${lang}/language.json`);
    const chapter = (await json(`stories/fantasy/${lang}/chapters.json`))[0];
    await button("Ajustes").click();
    await button(studied.language.name.es).click();
    await button(stories.find((story) => story.id === "fantasy").title.es).click();
    await button("Camino").click();
    await button("Abrir capítulo").first().click();
    // A cold-open panel comes first, then the recap narration.
    if (chapter.opening) {
      await page.locator(".scene-open .art").waitFor();
      await button("Empezar escena").click();
    }
    if (chapter.recap?.length) await readLines("Continuar");
    // The first new word whose example has more than one word.
    const vocab = chapter.lessons[0].prep.vocab.map((id) => studied.words.find((word) => word.id === id));
    const at = vocab.findIndex((word) => word.examples[0].tokens.filter((token) => token.lemmaId !== "punct").length > 1);
    const first = vocab[at];
    for (let i = 0; i < at; i++) await button("Siguiente", page.locator(".prep-deck")).click();
    const line = page.locator(".word-card .example .studied-line");
    const shown = await line.evaluate((element) => {
      const copy = element.cloneNode(true);
      // Drop the reading aids: German articles, furigana and Russian stress marks.
      copy.querySelectorAll("sup, rt, style").forEach((aid) => aid.remove());
      return copy.textContent.replace(/\u0301/g, "");
    });
    assert.equal(shown, join(first.examples[0].tokens), `${lang} words are spaced`);
    assert.match(shown, / /, `${lang} example has spaces`);
    await snap(`prep-${lang}`);
    while (!(await page.locator(".explanation-table").count())) {
      await button("Siguiente", page.locator(".prep-deck")).click();
    }
    await page.locator(".explanation-table .studied-line").first().waitFor();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await fits(), `${lang} table fits ${width}px`);
      await snap(`table-${lang}-${width}`);
    }
    await button("Volver al camino", page.locator(".player-header")).click();
  }

  assert.deepEqual(errors, []);
  console.log("Offline walkthrough passed: Tokyo c01 end to end, deck, grammar review, practice mode, fantasy c01, " +
    (fantasyLore.length ? "a legend, " : "") + "and spaced de/ru words.");
} catch (error) {
  if (shots && failurePage) await failurePage.screenshot({ path: `${shots}/failure.png` }).catch(() => undefined);
  throw error;
} finally {
  await browser.close();
}
