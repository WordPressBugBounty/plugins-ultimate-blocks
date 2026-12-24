/**
 * Internal Dependencies
 */
import SpacingControl from "./SpacingControl";
import AttributeToolsPanelItem from "./AttributeToolsPanelItem";

/**
 * SpacingControl as a row of a ToolsPanel, such as the Dimensions panel.
 *
 * @param {Object}  props
 * @param {string}  props.label                 control label
 * @param {string}  props.attrKey               attribute of the sides object
 * @param {boolean} [props.showByDefault=false] show the row before it has a value
 * @param {number}  [props.minimumCustomValue]  smallest custom value
 * @param {Array}   [props.sides]               sides of the control
 * @param {string}  [props.help]                help text under the control
 */
function SpacingControlWithToolsPanel({
	label,
	attrKey,
	showByDefault = false,
	minimumCustomValue = 0,
	sides = ["top", "right", "bottom", "left"],
	help = "",
}) {
	return (
		<AttributeToolsPanelItem
			attrKey={attrKey}
			label={label}
			showByDefault={showByDefault}
			className="tools-panel-item-spacing"
		>
			<SpacingControl
				label={label}
				attrKey={attrKey}
				minimumCustomValue={minimumCustomValue}
				sides={sides}
				help={help}
			/>
		</AttributeToolsPanelItem>
	);
}

export default SpacingControlWithToolsPanel;
