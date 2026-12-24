/**
 * WordPress Dependencies
 */

import { useDispatch, useSelect } from "@wordpress/data";
import { __ } from "@wordpress/i18n";
import {
	useBlockEditContext,
	__experimentalColorGradientSettingsDropdown as ColorGradientSettingsDropdown,
	__experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients,
} from "@wordpress/block-editor";

/**
 * Add the WordPress default palette after the theme's, as a group of its own.
 *
 * @param {Array}       groups   palettes of the theme and the user
 * @param {Array|false} defaults default palette, if the editor has one
 * @param {string}      key      "colors" or "gradients"
 * @return {Array} palette groups
 */
const withDefaults = (groups, defaults, key) => [
	...(groups || []),
	...(defaults ? [{ name: "Default", slug: "default", [key]: defaults }] : []),
];

/**
 * A color row of the Color panel. With attrGradientKey the row offers gradients
 * as well, kept in an attribute of their own.
 *
 * @param {Object}   props
 * @param {string}   props.label                   row label
 * @param {string}   props.attrKey                 attribute of the color
 * @param {string}   [props.attrGradientKey]       attribute of the gradient
 * @param {Function} [props.onAttributesUpdate]    called with the attributes it sets
 */
function ColorSettings({
	label,
	attrKey,
	attrGradientKey,
	onAttributesUpdate = () => null,
}) {
	const { clientId } = useBlockEditContext();
	const { updateBlockAttributes } = useDispatch("core/block-editor");
	const attributes = useSelect(
		(select) => select("core/block-editor").getBlockAttributes(clientId),
		[clientId],
	);
	const setAttributes = (newAttributes) => {
		updateBlockAttributes(clientId, newAttributes);
		onAttributesUpdate(newAttributes);
	};
	const colorGradientSettings = useMultipleOriginColorsAndGradients();

	const { defaultColors, defaultGradients } = useSelect((select) => {
		const features =
			select("core/block-editor")?.getSettings()?.__experimentalFeatures;
		return {
			defaultColors: features?.color?.palette?.default,
			defaultGradients: features?.color?.gradients?.default,
		};
	}, []);

	const setting = {
		clearable: true,
		label,
		colorValue: attributes[attrKey],
		onColorChange: (newValue) => setAttributes({ [attrKey]: newValue }),
		//the panel's "Reset all" sets what this returns; blocks that copy the color
		//to their inner blocks still hear about the reset through onAttributesUpdate
		resetAllFilter: () => {
			const cleared = {
				[attrKey]: null,
				...(attrGradientKey ? { [attrGradientKey]: null } : {}),
			};
			onAttributesUpdate(cleared);
			return cleared;
		},
	};
	if (attrGradientKey) {
		setting.gradientValue = attributes[attrGradientKey];
		setting.onGradientChange = (newValue) =>
			setAttributes({ [attrGradientKey]: newValue });
	}

	return (
		<ColorGradientSettingsDropdown
			{...colorGradientSettings}
			colors={withDefaults(
				colorGradientSettings.colors,
				defaultColors,
				"colors",
			)}
			{...(attrGradientKey
				? {
						gradients: withDefaults(
							colorGradientSettings.gradients,
							defaultGradients,
							"gradients",
						),
					}
				: {})}
			enableAlpha
			panelId={clientId}
			title={__("Color Settings", "ultimate-blocks")}
			popoverProps={{
				placement: "left start",
			}}
			settings={[setting]}
		/>
	);
}

export default ColorSettings;
