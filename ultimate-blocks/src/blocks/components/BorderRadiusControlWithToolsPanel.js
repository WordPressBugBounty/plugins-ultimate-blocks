/**
 * Internal Dependencies
 */
import BorderRadiusControl from "./BorderRadiusControl";
import AttributeToolsPanelItem from "./AttributeToolsPanelItem";

/**
 * BorderRadiusControl as a row of a ToolsPanel, such as the Border panel.
 *
 * @param {Object} props
 * @param {string} props.label   control label
 * @param {string} props.attrKey attribute of the corner values
 */
function BorderRadiusControlWithToolsPanel({ label, attrKey }) {
	return (
		<AttributeToolsPanelItem attrKey={attrKey} label={label}>
			<BorderRadiusControl label={label} attrKey={attrKey} />
		</AttributeToolsPanelItem>
	);
}

export default BorderRadiusControlWithToolsPanel;
