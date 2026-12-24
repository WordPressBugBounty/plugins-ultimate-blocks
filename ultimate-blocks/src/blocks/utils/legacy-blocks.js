import { registerBlockType } from "@wordpress/blocks";

/**
 * Whether a legacy block type is needed in this editor.
 *
 * The legacy block names (ub/content-toggle, ub/button-block and so on) are
 * kept only so posts made with very old versions still open. They are
 * registered with block API version 1, and WordPress logs a deprecation
 * warning for every such block on every editor load, even when no post uses
 * it. The page passes window.ubLegacyBlocks: the legacy names found in the
 * post being edited, an empty list where none is needed (the settings page),
 * or "all" where the content is not known (site editor, widgets). Without that
 * value every legacy block is registered, as before.
 *
 * @param {string} name block name.
 * @return {boolean} true to register it
 */
export function isLegacyBlockNeeded(name) {
	const legacyBlocks = window.ubLegacyBlocks;

	return !Array.isArray(legacyBlocks) || legacyBlocks.includes(name);
}

/**
 * Register a legacy block type only when the content being edited uses it.
 *
 * @param {string} name     block name.
 * @param {Object} settings block settings.
 */
export function registerLegacyBlockType(name, settings) {
	if (isLegacyBlockNeeded(name)) {
		registerBlockType(name, settings);
	}
}
