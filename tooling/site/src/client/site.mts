/**
 * Browser script of the hhhop site: the language switch of the feature
 * pages, the only behaviour on the site.
 *
 * Every implementation is in the HTML. A class on `<html>` decides
 * which one is visible; an inline script in `<head>` applies a stored
 * choice before first paint. This file handles the buttons: it shows
 * the chosen language and stores the choice for every feature page.
 *
 * The build turns the compiled module into a classic script, so it must
 * not import or export anything.
 */

/** Key the chosen language is stored under. */
const STORAGE_KEY = 'hhhop.lang';
/**
 * Languages with a class on `<html>`: `lang-go` or `lang-py` shows that
 * implementation instead of the TypeScript one, which needs no class.
 */
const CLASS_LANGUAGES = ['go', 'py'] as const;

/** A language the switch can show. */
type SwitchLanguage = 'ts' | (typeof CLASS_LANGUAGES)[number];

/** Shows the implementation in `language` and remembers the choice. */
function selectLanguage(language: SwitchLanguage): void {
	for (const other of CLASS_LANGUAGES) {
		document.documentElement.classList.toggle(`lang-${other}`, other === language);
	}
	try {
		localStorage.setItem(STORAGE_KEY, language);
	} catch {
		// Storage may be unavailable; the choice then lasts for this page only.
	}
}

document.addEventListener('click', (event) => {
	const target = event.target;
	if (!(target instanceof Element)) return;
	const button = target.closest('button.lang');
	if (!(button instanceof HTMLButtonElement)) return;
	const chosen = button.dataset['lang'];
	const language: SwitchLanguage = chosen === 'go' || chosen === 'py' ? chosen : 'ts';
	selectLanguage(language);
	// The pressed button sits in the panel that was just hidden: move focus to its twin in the visible one.
	document.querySelector<HTMLButtonElement>(`.impl[data-lang="${language}"] button.lang[data-lang="${language}"]`)?.focus();
});
