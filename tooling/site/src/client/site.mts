/**
 * Browser script of the hhhop site: the language switch of the feature
 * pages, the only behaviour on the site.
 *
 * Both implementations are in the HTML. A class on `<html>` decides
 * which one is visible; an inline script in `<head>` applies a stored
 * choice before first paint. This file handles the buttons: it shows
 * the chosen language and stores the choice for every feature page.
 *
 * The build turns the compiled module into a classic script, so it must
 * not import or export anything.
 */

/** Key the chosen language is stored under. */
const STORAGE_KEY = 'hhhop.lang';
/** Class on `<html>` that shows the Go implementation instead of the TypeScript one. */
const GO_CLASS = 'lang-go';

/** Shows the implementation in `language` and remembers the choice. */
function selectLanguage(language: 'ts' | 'go'): void {
	document.documentElement.classList.toggle(GO_CLASS, language === 'go');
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
	const language = button.dataset['lang'] === 'go' ? 'go' : 'ts';
	selectLanguage(language);
	// The pressed button sits in the panel that was just hidden: move focus to its twin in the visible one.
	document.querySelector<HTMLButtonElement>(`.impl[data-lang="${language}"] button.lang[data-lang="${language}"]`)?.focus();
});
