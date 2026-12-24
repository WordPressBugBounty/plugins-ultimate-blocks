import {
	useBlockEditContext,
	__experimentalLetterSpacingControl as WPLetterSpacingControl,
} from "@wordpress/block-editor";
import { isEmpty } from "lodash";
import { __ } from "@wordpress/i18n";
import { useSelect, useDispatch } from "@wordpress/data";
import {
	__experimentalToolsPanelItem as ToolsPanelItem,
	BaseControl,
} from "@wordpress/components";

function LetterSpacingControl({
	attrKey,
	label,
	showDefault,
	isSingle = true,
}) {
	const { clientId } = useBlockEditContext();
	const attributes = useSelect(
		(select) => select("core/block-editor").getBlockAttributes(clientId),
		[clientId],
	);
	const { updateBlockAttributes } = useDispatch("core/block-editor");
	const setAttributes = (newAttributes) => {
		updateBlockAttributes(clientId, newAttributes);
	};
	return (
		<ToolsPanelItem
			className={isSingle ? "single-column" : ""}
			panelId={clientId}
			isShownByDefault={showDefault}
			resetAllFilter={() =>
				setAttributes({
					[attrKey]: {},
				})
			}
			label={label}
			hasValue={() => !isEmpty(attributes[attrKey])}
			onDeselect={() => {
				setAttributes({ [attrKey]: "" });
			}}
		>
			<BaseControl label={label} className="ub-show-custom-label">
				<WPLetterSpacingControl
					value={attributes[attrKey]}
					onChange={(newValue) => setAttributes({ [attrKey]: newValue })}
					__unstableInputWidth="auto"
					size="__unstable-large"
				/>
			</BaseControl>
		</ToolsPanelItem>
	);
}

export default LetterSpacingControl;
