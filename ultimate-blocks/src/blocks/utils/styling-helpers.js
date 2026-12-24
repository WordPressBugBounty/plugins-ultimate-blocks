import { omitBy, isUndefined, trim, isEmpty } from "lodash";

function hasSplitBorders(border = {}) {
	const sides = ["top", "right", "bottom", "left"];

	for (const side in border) {
		if (sides.includes(side)) {
			return true;
		}
	}

	return false;
}
/**
 * Checks is given value is a spacing preset.
 *
 * @param {string} value Value to check
 *
 * @return {boolean} Return true if value is string in format var:preset|spacing|.
 */
export function isValueSpacingPreset(value) {
	if (!value?.includes) {
		return false;
	}
	return value === "0" || value.includes("var:preset|spacing|");
}

/**
 * Converts a spacing preset into a custom value.
 *
 * @param {string} value Value to convert.
 *
 * @return {string | undefined} CSS var string for given spacing preset value.
 */
export function getSpacingPresetCssVar(value) {
	if (!value) {
		return;
	}

	const slug = value.match(/var:preset\|spacing\|(.+)/);

	if (!slug) {
		return value;
	}

	return `var(--wp--preset--spacing--${slug[1]})`;
}

/**
 * Generates CSS box-shadow value from shadow object.
 *
 * @param {Object} shadow Shadow object with settings
 * @return {string|undefined} CSS box-shadow value
 */
export function getBoxShadowCss(shadow) {
	if (isEmpty(shadow)) {
		return undefined;
	}

	// Handle preset shadows with direct shadow values
	if (shadow.preset && shadow.preset !== "custom" && shadow.shadow) {
		return shadow.shadow;
	}

	if (shadow.preset && shadow.preset !== "custom" && !shadow.color) {
		return undefined;
	}

	const {
		horizontal = 0,
		vertical = 0,
		blur = 0,
		spread = 0,
		color = "rgba(0, 0, 0, 0.2)",
		inset = false,
	} = shadow;

	return `${inset ? "inset " : ""}${horizontal}px ${vertical}px ${blur}px ${spread}px ${color}`;
}

export function getSpacingCss(object) {
	let css = {};
	if (!object) {
		return css;
	}
	for (const [key, value] of Object.entries(object)) {
		if (isValueSpacingPreset(value)) {
			css[key] = getSpacingPresetCssVar(value);
		} else {
			css[key] = value;
		}
	}
	return css;
}

/**
 * The padding and margin of a block as React style properties, for the
 * editor. An unset side is undefined, so React leaves it out.
 *
 * @param {Object} padding Padding attribute, one value per side.
 * @param {Object} margin  Margin attribute, one value per side.
 * @return {Object} paddingTop to marginLeft, in top, right, bottom, left order.
 */
export function getSpacingStyles(padding, margin) {
	const paddingCss = getSpacingCss(padding);
	const marginCss = getSpacingCss(margin);

	return {
		paddingTop: paddingCss.top,
		paddingRight: paddingCss.right,
		paddingBottom: paddingCss.bottom,
		paddingLeft: paddingCss.left,
		marginTop: marginCss.top,
		marginRight: marginCss.right,
		marginBottom: marginCss.bottom,
		marginLeft: marginCss.left,
	};
}

/**
 * Function that's help you to generate splitted or non splitted border CSS.
 * @param {object} object border attributes
 *
 * @return {{ css:object }} A css object
 */
export const getBorderCSS = (object) => {
	let css = {};

	if (!hasSplitBorders(object)) {
		css["top"] = object;
		css["right"] = object;
		css["bottom"] = object;
		css["left"] = object;
		return css;
	}
	return object;
};
/**
 *  Check values are mixed.
 * @param {any} values - value string or object
 * @returns true | false
 */
export function hasMixedValues(values = {}) {
	return typeof values === "string";
}
export function splitBorderRadius(value) {
	const isValueMixed = hasMixedValues(value);
	const splittedBorderRadius = {
		topLeft: value,
		topRight: value,
		bottomLeft: value,
		bottomRight: value,
	};
	return isValueMixed ? splittedBorderRadius : value;
}

/**
 * The CSS value of one border side, such as "2px solid #ff0000".
 *
 * Without a default color, a side that has a width but no color is left
 * without one, so the browser uses the text color. The Icon block saves this
 * output in its markup, so it must stay exactly as it is. Pro blocks pass
 * "#000000" to match what their PHP renders.
 *
 * @param {Object} border       Border with one entry per side.
 * @param {string} side         top, right, bottom or left.
 * @param {string} defaultColor Color for a side that has a width but no color.
 * @return {string} CSS value of the side.
 */
export function getSingleSideBorderValue(border, side, defaultColor) {
	const hasWidth = !isEmpty(border[side]?.width);
	const color = border[side]?.color;
	const colorValue =
		defaultColor === undefined
			? hasWidth && isEmpty(color)
				? ""
				: color
			: hasWidth && isEmpty(color)
				? defaultColor
				: (color ?? "");

	return `${border[side]?.width ?? ""} ${
		hasWidth && isEmpty(border[side]?.style)
			? "solid"
			: (border[side]?.style ?? "")
	} ${colorValue}`;
}

export function getBorderVariablesCss(border, slug, defaultColor) {
	const borderInFourDimension = getBorderCSS(border);
	const borderSides = ["top", "right", "bottom", "left"];
	let borders = {};
	for (let i = 0; i < borderSides.length; i++) {
		const side = borderSides[i];
		const sideProperty = [`--ub-${slug}-border-${side}`];
		const sideValue = getSingleSideBorderValue(
			borderInFourDimension,
			side,
			defaultColor,
		);
		borders[sideProperty] = sideValue;
	}

	return borders;
}

/**
 * The border-top, border-right, border-bottom and border-left CSS of a border.
 *
 * @param {Object} border       Border, split by side or the same on all sides.
 * @param {string} defaultColor Color for a side that has a width but no color.
 * @return {Object} CSS properties and their values.
 */
export function getBorderStyles(border, defaultColor) {
	const borderInFourDimension = getBorderCSS(border);
	const borderSides = ["top", "right", "bottom", "left"];
	let borders = {};
	for (let i = 0; i < borderSides.length; i++) {
		const side = borderSides[i];
		const sideProperty = [`border-${side}`];
		const sideValue = getSingleSideBorderValue(
			borderInFourDimension,
			side,
			defaultColor,
		);
		borders[sideProperty] = sideValue;
	}

	return borders;
}

export function generateStyles(styles) {
	return omitBy(
		styles,
		(value) =>
			value === false ||
			isEmpty(value) ||
			isUndefined(value) ||
			trim(value) === "" ||
			trim(value) === "undefined undefined undefined",
	);
}

export function getBackgroundColorVar(
	attributes,
	bgColorAttrKey,
	gradientAttrKey,
) {
	if (!isEmpty(attributes[bgColorAttrKey])) {
		return attributes[bgColorAttrKey];
	} else if (!isEmpty(attributes[gradientAttrKey])) {
		return attributes[gradientAttrKey];
	} else {
		return "";
	}
}
