import { omitBy, isUndefined, trim, isEmpty } from "lodash";
import { getSpacingStyles } from "../utils/styling-helpers";

export function getStyles(attributes) {
	const { padding, margin } = attributes;

	let styles = {
		...getSpacingStyles(padding, margin),
	};

	return omitBy(
		styles,
		(value) =>
			value === false ||
			isEmpty(value) ||
			isUndefined(value) ||
			trim(value) === "" ||
			trim(value) === "undefined undefined undefined"
	);
}
