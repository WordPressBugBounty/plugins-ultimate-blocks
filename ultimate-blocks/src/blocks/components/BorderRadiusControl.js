/**
 * WordPress Dependencies
 */
import { __ } from "@wordpress/i18n";
import {
	useBlockEditContext,
	__experimentalBorderRadiusControl as WPBorderRadiusControl,
} from "@wordpress/block-editor";
import { useSelect, useDispatch } from "@wordpress/data";
import { BaseControl } from "@wordpress/components";
import { splitBorderRadius } from "../utils/styling-helpers";

/**
 * Border radius control with a label and optional help. It edits the attribute
 * named by attrKey, or, without attrKey, the given values through onChange.
 * BorderRadiusControlWithToolsPanel puts it in a ToolsPanel.
 *
 * @param {Object}   props
 * @param {string}   props.label      control label
 * @param {string}   [props.attrKey]  attribute of the corner values
 * @param {Object}   [props.values]   corner values, without attrKey
 * @param {Function} [props.onChange] change handler, gets the corner values
 * @param {string}   [props.help]     help text under the control
 */
export default function BorderRadiusControl({
	label,
	attrKey,
	values,
	onChange,
	help,
}) {
	const { clientId } = useBlockEditContext();

	const attributes = useSelect(
		(select) => {
			if (!attrKey) return {};
			return select("core/block-editor").getBlockAttributes(clientId);
		},
		[clientId, attrKey],
	);

	const { updateBlockAttributes } = useDispatch("core/block-editor");

	const resolvedValues = attrKey ? attributes?.[attrKey] : values;

	const handleChange = (newValues) => {
		const splitted = splitBorderRadius(newValues);
		if (onChange) {
			onChange(splitted);
		}
		if (attrKey) {
			updateBlockAttributes(clientId, { [attrKey]: splitted });
		}
	};

	return (
		<BaseControl className="ub-show-custom-label" label={label} help={help}>
			<WPBorderRadiusControl values={resolvedValues} onChange={handleChange} />
		</BaseControl>
	);
}
