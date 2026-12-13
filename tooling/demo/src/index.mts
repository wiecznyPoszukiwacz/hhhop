/**
 * hhhop presentation engine — public entry point.
 *
 * The core is browser-safe: no DOM, no Node APIs, zero runtime
 * dependencies. `loadScenario` fetches a scenario document and checks
 * it, `parseScenario` checks one that is already parsed, and `Player`
 * plays the result. `loadCatalogue` fetches the catalogue of a stage,
 * and `entryOf` finds in it the scenario an address asks for.
 */

export * from './types.mjs';
export { applyParts, applyStep, DiffError, emptyPanes, GENERATED_ID_PREFIX, replay } from './apply.mjs';
export { addressOf, CATALOGUE_FORMAT, CatalogueError, entryOf, loadCatalogue, parseCatalogue, requestedScenario, SCENARIO_PARAMETER } from './catalogue.mjs';
export { countLines, countMarks } from './count.mjs';
export { driftedText, driftGroups, driftPause, MAX_DRIFT_PAUSE, MIN_DRIFT_PAUSE, nextTurn } from './drift.mjs';
export { linkMap } from './links.mjs';
export { LoadError, loadScenario } from './load.mjs';
export { Player } from './player.mjs';
export { formatSettings, MAX_TEXT_SIZE, MIN_TEXT_SIZE, parseSettings, SETTINGS_KEY, SPEEDS, TEXT_SIZES, textSizeOf } from './settings.mjs';
export { MAX_STATES, parseScenario, SCENARIO_FORMAT, ScenarioError, validateScenario } from './scenario.mjs';
export { panesOn, sideOf } from './sides.mjs';
export { trailOf } from './trail.mjs';
