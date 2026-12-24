/**
 * WordPress Dependencies
 */
import { isEmpty } from "lodash";
import { useBlockEditContext } from "@wordpress/block-editor";
import { useSelect, useDispatch } from "@wordpress/data";
import { __experimentalToolsPanelItem as ToolsPanelItem } from "@wordpress/components";

/**
 * A ToolsPanel row for one attribute of the block. The row's reset and the
 * panel's "Reset all" clear the attribute, and the panel counts the row as set
 * while the attribute has a value. The control itself is the child.
 *
 * @param {Object}    props
 * @param {string}    props.attrKey               attribute the row stands for
 * @param {string}    props.label                 row label in the panel menu
 * @param {*}         [props.emptyValue={}]       value of the cleared attribute
 * @param {boolean}   [props.showByDefault=false] show the row before it has a value
 * @param {string}    [props.className]           extra class of the row
 * @param {ReactNode} props.children              the control
 */
function AttributeToolsPanelItem({
	attrKey,
	label,
	emptyValue = {},
	showByDefault = false,
	className,
	children,
}) {
	const { clientId } = useBlockEditContext();
	const value = useSelect(
		(select) =>
			select("core/block-editor").getBlockAttributes(clientId)?.[attrKey],
		[clientId, attrKey],
	);
	const { updateBlockAttributes } = useDispatch("core/block-editor");
	const clear = () =>
		updateBlockAttributes(clientId, { [attrKey]: emptyValue });

	return (
		<ToolsPanelItem
			panelId={clientId}
			label={label}
			className={className}
			isShownByDefault={showByDefault}
			hasValue={() => !isEmpty(value)}
			onDeselect={clear}
			resetAllFilter={() => ({ [attrKey]: emptyValue })}
		>
			{children}
		</ToolsPanelItem>
	);
}

export default AttributeToolsPanelItem;
