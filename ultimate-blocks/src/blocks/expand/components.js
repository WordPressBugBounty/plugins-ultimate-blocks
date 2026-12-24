import { useEffect } from "react";
import { useUniqueBlockID } from "../../common";
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";

import { __ } from "@wordpress/i18n";
import {
	InnerBlocks,
	InspectorControls,
	BlockControls,
	useBlockProps,
} from "@wordpress/block-editor";
import { SpacingControl } from "../components";
import {
	PanelBody,
	SelectControl,
	RangeControl,
	TextControl,
	ToggleControl,
} from "@wordpress/components";
import { generateStyles, getSpacingStyles } from "../utils/styling-helpers";
export function ExpandRoot(props) {
	const {
		block,
		attributes,
		setAttributes,
		isSelected,
		rootBlockClientId,
		fadeControl,
		buttonColorControl,
		buttonSpacingControl,
		buttonStyles,
	} = props;

	const {
		blockID,
		allowScroll,
		scrollOption,
		scrollOffset,
		scrollTarget,
		scrollTargetType,
		padding,
		margin,
	} = attributes;
	const blockProps = useBlockProps();

	const styleClipboard = createStyleClipboard("ub_expand_copied_style", [
		"toggleAlign",
		"padding",
		"margin",
	]);

	useEffect(() => {
		if (blockID === "") {
			setAttributes({ blockID: block.clientId });
		}
	}, []);
	useUniqueBlockID(blockID, block?.clientId, rootBlockClientId, setAttributes);

	const showPreviewText = __("show more");

	const hidePreviewText = __("show less");

	let styles = {
		...getSpacingStyles(padding, margin),
		...(buttonStyles || {}),
	};
	return (
		<div {...blockProps}>
			<BlockControls>
				<GenericStyleControl
					attributes={attributes}
					setAttributes={setAttributes}
					clipboard={styleClipboard}
					blockName="Expand"
				/>
			</BlockControls>
			{isSelected && (
				<>
					<InspectorControls group="settings">
						<PanelBody title={__("Scroll", "ultimate-blocks")} initialOpen={true}>
							<ToggleControl
								label={__("Allow scrolling", "ultimate-blocks")}
								id="ub_expand_toggle_display"
								checked={allowScroll}
								onChange={() => setAttributes({ allowScroll: !allowScroll })}
							/>
							{allowScroll && (
								<>
									<SelectControl
										label={__("Scroll offset adjustment")}
										value={scrollOption}
										options={[
											{
												label: __(
													"Relative to first available fixed/sticky element",
												),
												value: "auto",
											},
											{
												label: __("Relative to a specific element"),
												value: "namedelement",
											},
											{ label: __("Fixed height"), value: "fixedamount" },
										]}
										onChange={(scrollOption) => setAttributes({ scrollOption })}
									/>
									{scrollOption === "namedelement" && (
										<>
											<SelectControl
												label={__("Scroll reference name type")}
												value={scrollTargetType}
												options={["id", "class", "element"].map((a) => ({
													label: __(a),
													value: a,
												}))}
												onChange={(scrollTargetType) =>
													setAttributes({ scrollTargetType })
												}
											/>
											<TextControl
												label={__("Reference element for scroll offset")}
												value={scrollTarget}
												onChange={(scrollTarget) =>
													setAttributes({ scrollTarget })
												}
											/>
										</>
									)}
									{scrollOption === "fixedamount" && (
										<RangeControl
											label={__("Scroll offset (pixels)")}
											value={scrollOffset}
											onChange={(scrollOffset) =>
												setAttributes({ scrollOffset })
											}
											min={0}
											max={200}
											allowReset
										/>
									)}
								</>
							)}
							{fadeControl && fadeControl}
						</PanelBody>
					</InspectorControls>
					{buttonColorControl && buttonColorControl}
					<InspectorControls group="styles">
						<PanelBody
							title={__("Dimensions", "ultimate-blocks")}
							initialOpen={false}
						>
							<SpacingControl
								showByDefault
								attrKey="padding"
								label={__("Padding", "ultimate-blocks")}
							/>
							<SpacingControl
								minimumCustomValue={-Infinity}
								showByDefault
								attrKey="margin"
								label={__("Margin", "ultimate-blocks")}
							/>
							{buttonSpacingControl && buttonSpacingControl}
						</PanelBody>
					</InspectorControls>
				</>
			)}
			<div className="ub-expand" style={generateStyles(styles)}>
				<InnerBlocks
					templateLock={"all"}
					template={[
						[
							"ub/expand-portion",
							{
								displayType: "partial",
								clickText: showPreviewText,
								isVisible: true,
							},
						],
						[
							"ub/expand-portion",
							{
								displayType: "full",
								clickText: hidePreviewText,
								isVisible: false,
							},
						],
					]}
				/>
			</div>
		</div>
	);
}
