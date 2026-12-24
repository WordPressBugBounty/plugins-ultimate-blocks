import { __ } from "@wordpress/i18n";
import { isEmpty } from "lodash";
import { createBlock } from "@wordpress/blocks";
import { select, useSelect, useDispatch } from "@wordpress/data";
import { store as editorStore } from "@wordpress/editor";
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";
import {
	RichText,
	InnerBlocks,
	InspectorControls,
	AlignmentToolbar,
	BlockControls,
	useBlockProps,
	JustifyContentControl,
} from "@wordpress/block-editor";
import {
	PanelBody,
	RangeControl,
	ToolbarGroup,
	ToolbarButton,
	RadioControl,
	TextareaControl,
	Notice,
} from "@wordpress/components";
import classnames from "classnames";
import { IconControl } from "$Library/ub-common/Components";
import { DeviceControlSwitcher } from "../components";

import { dashesToCamelcase, getParentBlock, useUniqueBlockID } from "../../common";
import { fas } from "@fortawesome/free-solid-svg-icons";
import { fab } from "@fortawesome/free-brands-svg-icons";
import { useEffect } from "react";
import { library } from "@fortawesome/fontawesome-svg-core";
import { ColorSettings, SpacingControl } from "../components";
import {
	FontFamilyControl,
	CustomFontSizePicker,
	FontAppearanceControl,
	LineHeightControl,
	LetterSpacingControl,
	TextDecorationControl,
	TextTransformControl,
} from "../components";
import { generateStyles, getSpacingStyles } from "../utils/styling-helpers";
import { isValidSVG } from "./utils";

library.add(fas, fab);

const allIcons = { ...fas, ...fab };

function convertOldStyledList(list) {
	let openingLiLocs = [...list.matchAll(/<li>/g)].map((l) => l.index);
	let closingLiLocs = [...list.matchAll(/<\/li>/g)].map((l) => l.index);
	let openingUlLocs = [...list.matchAll(/<ul>/g)].map((l) => l.index);
	let closingUlLocs = [...list.matchAll(/<\/ul>/g)].map((l) => l.index);

	let liLocs = pairTags(openingLiLocs, closingLiLocs);
	let ulLocs = pairTags(openingUlLocs, closingUlLocs);

	function pairTags(openingTagLocs, closingTagLocs) {
		let pairs = [];

		if (openingTagLocs.length === closingTagLocs.length) {
			pairs = openingTagLocs.map((o) => [o]);

			closingTagLocs.forEach((tagLoc) => {
				pairs[pairs.findLastIndex((a) => a[0] < tagLoc && a.length === 1)].push(
					tagLoc,
				);
			});
		}

		return pairs;
	}

	function listToArray(list) {
		let itemArray = [];

		list.forEach((item, i) => {
			const subitems = list.filter(
				(li) => li[0] > list[i][0] && li[1] < list[i][1],
			);
			const parentItems = list.filter(
				(li) => li[0] < list[i][0] && li[1] > list[i][1],
			);

			if (!parentItems.length) {
				itemArray.push(item);
				if (subitems.length) {
					itemArray.push(listToArray(subitems));
				}
			}
		});

		return itemArray;
	}

	const nestedItems = listToArray(liLocs);

	function renderItems(listArray) {
		let items = [];

		listArray.forEach((item) => {
			if (Array.isArray(item[0])) {
				items.push(renderItems(item));
			} else {
				items.push(
					list.substring(
						item[0] + 4,
						Math.min(
							item[1],
							...openingUlLocs.filter((ul) => ul > item[0] && ul < item[1]),
						),
					),
				);
			}
		});

		return items;
	}

	return renderItems(nestedItems);
}

function EditorComponent(props) {
	const {
		block,
		getBlock,
		getBlockParentsByBlockName,
		getClientIdsOfDescendants,
		getClientIdsWithDescendants,
		rootBlockClientId,
	} = useSelect((select) => {
		const {
			getBlock,
			getBlockParentsByBlockName,
			getClientIdsOfDescendants,
			getClientIdsWithDescendants,
			getBlockRootClientId,
		} = select("core/block-editor");
		const block = getBlock(props.clientId);
		const rootBlockClientId = getBlockRootClientId(block.clientId);

		return {
			block,
			getBlock,
			getBlockParentsByBlockName,
			getClientIdsOfDescendants,
			getClientIdsWithDescendants,
			rootBlockClientId,
		};
	});

	// Get device type from Gutenberg's responsive preview to apply correct columns
	const { deviceType } = useSelect((select) => {
		const { getDeviceType } = select(editorStore);
		return {
			deviceType: getDeviceType ? getDeviceType() : "Desktop",
		};
	});
	const { replaceInnerBlocks, updateBlockAttributes } =
		useDispatch("core/block-editor");
	const { isSelected, attributes, setAttributes } = props;

	const {
		blockID,
		list,
		selectedIcon,
		iconSource,
		customIconSVG,
		iconColor,
		iconSize,
		itemSpacing,
		isRootList,
		textColor,
		backgroundColor,
		fontSize,
		columns,
		tabletColumns,
		maxMobileColumns,
		alignment,
		listAlignment,
		padding,
		margin,
		listFontFamily,
		listFontSize,
		listFontAppearance,
		listLineHeight,
		listLetterSpacing,
		listTextDecoration,
		listTextTransform,
	} = attributes;

	// Determine which column value to use based on device preview
	const getActiveColumns = () => {
		const device = deviceType;

		if (device === "Mobile") {
			// Mobile: use maxMobileColumns, fallback to tabletColumns, then columns
			return maxMobileColumns ?? tabletColumns ?? columns ?? 1;
		} else if (device === "Tablet") {
			// Tablet: use tabletColumns, fallback to columns
			return tabletColumns ?? columns ?? 1;
		}
		// Desktop: use columns
		return columns ?? 1;
	};

	const activeColumns = getActiveColumns();
	const blockProps = useBlockProps({
		className: classnames({
			[`ub-list-alignment-${listAlignment}`]: !isEmpty(listAlignment),
		}),
	});
	useEffect(() => {
		if (blockID === "") {
			setAttributes({ blockID: block.clientId });
		}

		function convertListToBlocks(items) {
			let blockArray = [];
			items.forEach((item, i) => {
				if (typeof item === "string") {
					let childBlocks = [];
					if (items.length > i && Array.isArray(items[i + 1])) {
						childBlocks = convertListToBlocks(items[i + 1]);
					}
					blockArray.push(
						createBlock(
							"ub/styled-list-item",
							{ itemText: item },
							childBlocks.length > 0
								? [createBlock("ub/styled-list", {}, childBlocks)]
								: [],
						),
					);
				}
			});
			return blockArray;
		}

		if (
			list !== "" &&
			getBlockParentsByBlockName(block.clientId, [
				"ub/styled-list",
				"ub/styled-list-item",
			]).length === 0
		) {
			const oldListData = convertOldStyledList(list);

			const convertedBlocks = convertListToBlocks(oldListData);
			replaceInnerBlocks(block.clientId, convertedBlocks);

			setAttributes({ list: "" });
		}
	}, []);
	useUniqueBlockID(blockID, block?.clientId, rootBlockClientId, setAttributes);

	const styleClipboard = createStyleClipboard("ub_styled_list_copied_style", [
		"selectedIcon",
		"iconColor",
		"iconSize",
		"itemSpacing",
		"textColor",
		"backgroundColor",
		"fontSize",
		"columns",
		"maxMobileColumns",
		"alignment",
		"listAlignment",
		"padding",
		"margin",
		"listFontFamily",
		"listFontSize",
		"listFontAppearance",
		"listLineHeight",
		"listLetterSpacing",
		"listTextDecoration",
		"listTextTransform",
	]);

	const listItemBlocks = getClientIdsOfDescendants([block.clientId]).filter(
		(ID) =>
			getBlock(ID).name === "ub/styled-list-item" ||
			getBlock(ID).name === "ub/styled-list",
	);

	function setAttributesToAllItems(newAttributes) {
		updateBlockAttributes(listItemBlocks, newAttributes);
	}

	const isRootOfList =
		getBlockParentsByBlockName(block.clientId, [
			"ub/styled-list",
			"ub/styled-list-item",
		]).length === 0;

	if (isRootList !== isRootOfList) {
		setAttributes({ isRootList: isRootOfList });
	}

	const listFontStyle = listFontAppearance?.fontStyle || "";
	const listFontWeight = listFontAppearance?.fontWeight || "";

	const styles = {
		backgroundColor: backgroundColor,
		...getSpacingStyles(padding, margin),
		fontFamily: listFontFamily || undefined,
		fontSize: listFontSize || undefined,
		fontStyle: listFontStyle || undefined,
		fontWeight: listFontWeight || undefined,
		lineHeight: listLineHeight || undefined,
		letterSpacing: listLetterSpacing || undefined,
		textDecoration: listTextDecoration || undefined,
		textTransform: listTextTransform || undefined,
	};
	if (!padding?.left) {
		styles.paddingLeft = iconSize ? `${(6 + iconSize) / 10}em` : "";
	}
	return (
		<div {...blockProps}>
			{isSelected && isRootOfList && (
				<>
					<InspectorControls group="settings">
						<PanelBody title={__("Icon")} initialOpen={true}>
							<RadioControl
								label={__("Icon Source", "ultimate-blocks")}
								selected={iconSource || "fontawesome"}
								options={[
									{
										label: __("Icon Library", "ultimate-blocks"),
										value: "fontawesome",
									},
									{
										label: __("Custom SVG", "ultimate-blocks"),
										value: "custom",
									},
								]}
								onChange={(value) => {
									setAttributes({ iconSource: value });
									setAttributesToAllItems({ iconSource: value });
								}}
							/>

							{iconSource === "custom" ? (
								<>
									<TextareaControl
										label={__("Custom SVG Code", "ultimate-blocks")}
										value={customIconSVG || ""}
										onChange={(value) => {
											setAttributes({ customIconSVG: value });
											setAttributesToAllItems({ customIconSVG: value });
										}}
										placeholder={__(
											"Paste your SVG code here...",
											"ultimate-blocks",
										)}
										rows={8}
										help={__(
											"Paste the complete SVG markup for your custom icon. This will apply to all list items.",
											"ultimate-blocks",
										)}
									/>
									{customIconSVG && isValidSVG(customIconSVG) && (
										<div
											style={{
												marginTop: "10px",
												padding: "10px",
												border: "1px solid #ddd",
												borderRadius: "4px",
												textAlign: "center",
											}}
										>
											<p style={{ marginBottom: "5px", fontSize: "12px" }}>
												{__("Preview:", "ultimate-blocks")}
											</p>
											<div
												style={{
													width: `${iconSize * 10}px`,
													height: `${iconSize * 10}px`,
													margin: "0 auto",
													display: "inline-flex",
													alignItems: "center",
													justifyContent: "center",
												}}
												dangerouslySetInnerHTML={{ __html: customIconSVG }}
											/>
										</div>
									)}
									{customIconSVG && !isValidSVG(customIconSVG) && (
										<Notice status="error" isDismissible={false}>
											{__(
												"The SVG code is not valid. Please check your markup.",
												"ultimate-blocks",
											)}
										</Notice>
									)}
								</>
							) : (
								<IconControl
									selectedIcon={selectedIcon}
									label={__("Icon", "ultimate-blocks")}
									onIconSelect={(newIcon) => {
										const icon = newIcon || "";
										// The picker also reports the current icon when it
										// mounts. Only a real change may reach the items, or
										// selecting the list would overwrite their own icons.
										if (icon === (selectedIcon || "")) {
											return;
										}
										setAttributes({ selectedIcon: icon });
										setAttributesToAllItems({ selectedIcon: icon });
									}}
								/>
							)}

							<p>{__("Icon size")}</p>
							<RangeControl
								value={iconSize}
								onChange={(iconSize) => {
									setAttributes({ iconSize });
									setAttributesToAllItems({ iconSize });
								}}
								min={1}
								max={10}
							/>
						</PanelBody>

						<PanelBody title={__("Layout", "ultimate-blocks")} initialOpen={false}>
							<DeviceControlSwitcher label={__("Columns")} />
							{deviceType === "Desktop" && (
								<RangeControl
									value={columns}
									onChange={(columns) => setAttributes({ columns })}
									min={1}
									max={4}
									help={__("Columns for desktop screens (>1024px)")}
								/>
							)}
							{deviceType === "Tablet" && (
								<RangeControl
									value={tabletColumns || columns}
									onChange={(tabletColumns) => setAttributes({ tabletColumns })}
									min={1}
									max={4}
									help={__("Columns for tablet screens (600px - 1024px)")}
								/>
							)}
							{deviceType === "Mobile" && (
								<RangeControl
									value={maxMobileColumns}
									onChange={(maxMobileColumns) =>
										setAttributes({ maxMobileColumns })
									}
									min={1}
									max={columns}
									help={__("Columns for mobile screens (<600px)")}
								/>
							)}
							<p>{__("Item spacing (pixels)")}</p>
							<RangeControl
								value={itemSpacing}
								onChange={(itemSpacing) => setAttributes({ itemSpacing })}
								min={0}
								max={50}
							/>
						</PanelBody>
					</InspectorControls>
					<InspectorControls group="color">
						<ColorSettings
							label={__("Icon color", "ultimate-blocks")}
							attrKey="iconColor"
							onAttributesUpdate={(updatedAttributes) =>
								setAttributesToAllItems(updatedAttributes)
							}
						/>
						<ColorSettings
							label={__("List Text Color", "ultimate-blocks")}
							attrKey="textColor"
						/>
						<ColorSettings
							label={__("List Background Color", "ultimate-blocks")}
							attrKey="backgroundColor"
						/>
					</InspectorControls>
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
						</PanelBody>
					</InspectorControls>
					<InspectorControls group="typography">
						<FontFamilyControl
							attrKey="listFontFamily"
							label={__("Font Family", "ultimate-blocks")}
						/>
						<CustomFontSizePicker
							attrKey="listFontSize"
							label={__("Font Size", "ultimate-blocks")}
						/>
						<FontAppearanceControl
							attrKey="listFontAppearance"
							label={__("Appearance", "ultimate-blocks")}
						/>
						<LineHeightControl
							attrKey="listLineHeight"
							label={__("Line Height", "ultimate-blocks")}
						/>
						<LetterSpacingControl
							attrKey="listLetterSpacing"
							label={__("Letter Spacing", "ultimate-blocks")}
						/>
						<TextDecorationControl
							attrKey="listTextDecoration"
							label={__("Decoration", "ultimate-blocks")}
						/>
						<TextTransformControl
							attrKey="listTextTransform"
							label={__("Letter Case", "ultimate-blocks")}
						/>
					</InspectorControls>
				</>
			)}
			{isSelected && isRootList && (
				<BlockControls>
					<AlignmentToolbar
						value={alignment}
						onChange={(value) => setAttributes({ alignment: value })}
					/>
					<ToolbarGroup>
						<JustifyContentControl
							value={attributes.listAlignment}
							allowedControls={["left", "center", "right"]}
							onChange={(next) => {
								setAttributes({ listAlignment: next });
							}}
						/>
					</ToolbarGroup>
				</BlockControls>
			)}
			{isSelected && isRootList && (
				<BlockControls>
					<GenericStyleControl
						attributes={attributes}
						setAttributes={setAttributes}
						clipboard={styleClipboard}
						blockName="Styled List"
					/>
				</BlockControls>
			)}
			<ul
				className={isRootList ? "ub_styled_list" : "ub_styled_list_sublist"}
				id={`ub-styled-list-${blockID}`}
				style={isRootList ? generateStyles(styles) : {}}
			>
				<InnerBlocks
					template={isRootOfList ? [["ub/styled-list-item"]] : []} //initial content
					templateLock={false}
					allowedBlocks={["ub/styled-list-item"]}
					renderAppender={false}
				/>
			</ul>
			{isRootOfList && (
				<style
					dangerouslySetInnerHTML={{
						__html: `
					#ub-styled-list-${blockID} li{
						color: ${textColor};
					}
					#ub-styled-list-${blockID} [data-type="ub/styled-list-item"]:not(:first-child){
						margin-top: ${itemSpacing}px;
					}
					#ub-styled-list-${blockID} .block-editor-inner-blocks > .block-editor-block-list__layout .ub_styled_list_sublist > .block-editor-inner-blocks > .block-editor-block-list__layout > [data-type="ub/styled-list-item"]:first-child{
						margin-top: ${itemSpacing}px;
					}
					#ub-styled-list-${blockID}  > .block-editor-inner-blocks > .block-editor-block-list__layout{
						column-count: ${activeColumns};
					}
					#ub-styled-list-${blockID} {
						text-align: ${alignment};
					}
					.ub-list-alignment-left #ub-styled-list-${blockID} .block-editor-inner-blocks > .block-editor-block-list__layout{
						width: fit-content;
						margin-right: auto;
						margin-left: 0;
					}
					.ub-list-alignment-center #ub-styled-list-${blockID} .block-editor-inner-blocks > .block-editor-block-list__layout{
						width: fit-content;
						margin-right: auto;
						margin-left: auto;
					}
					.ub-list-alignment-right #ub-styled-list-${blockID} .block-editor-inner-blocks > .block-editor-block-list__layout{
						width: fit-content;
						margin-right: 0;
						margin-left: auto;
					}
					`,
					}}
				/>
			)}
		</div>
	);
}

export function StyledListItem(props) {
	const { isSelected, attributes, setAttributes } = props;
	const {
		blockID,
		itemText,
		iconSize,
		iconColor,
		selectedIcon,
		iconSource,
		customIconSVG,
		fontSize,
		padding,
		margin,
		itemTextColor,
		itemBackgroundColor,
		itemFontFamily,
		itemFontSize,
		itemFontAppearance,
		itemLineHeight,
		itemLetterSpacing,
		itemTextDecoration,
		itemTextTransform,
	} = attributes;
	const {
		insertBlock,
		moveBlocksToPosition,
		removeBlock,
		replaceBlocks,
		updateBlockAttributes,
	} = useDispatch("core/block-editor");
	const {
		block,
		getBlock,
		getBlockIndex,
		currentBlockIndex,
		getBlockParents,
		listRootClientId,
		getBlockParentsByBlockName,
		getClientIdsOfDescendants,
		getClientIdsWithDescendants,
		getNextBlockClientId,
		getPreviousBlockClientId,
		rootBlockClientId,
	} = useSelect((select) => {
		const {
			getBlock,
			getBlockIndex,
			getBlockParents,
			getBlockParentsByBlockName,
			getClientIdsOfDescendants,
			getClientIdsWithDescendants,
			getNextBlockClientId,
			getPreviousBlockClientId,
			getBlockRootClientId,
		} = select("core/block-editor");
		const block = getBlock(props.clientId);
		const rootBlockClientId = getBlockRootClientId(block.clientId);

		return {
			block,
			getBlock,
			getBlockIndex,
			currentBlockIndex: getBlockIndex(props.clientId),
			getBlockParents,
			listRootClientId: getBlockParents(props.clientId, true)[0],
			getBlockParentsByBlockName,
			getClientIdsOfDescendants,
			getClientIdsWithDescendants,
			getNextBlockClientId,
			getPreviousBlockClientId,
			rootBlockClientId,
		};
	});

	const styles = {
		...getSpacingStyles(padding, margin),
	};
	const listRoot = getBlock(listRootClientId);
	const rootSelectedIcon = listRoot?.attributes?.selectedIcon ?? "check";
	const rootIconSource = listRoot?.attributes?.iconSource ?? "fontawesome";
	const rootCustomIconSVG = listRoot?.attributes?.customIconSVG ?? "";
	const rootIconColor = listRoot?.attributes?.iconColor ?? "#000000";
	const rootIconSize = listRoot?.attributes?.iconSize ?? 5;
	const rootFontSize = listRoot?.attributes?.fontSize ?? 0;
	const blockProps = useBlockProps({ style: generateStyles(styles) });

	useEffect(() => {
		const rootBlock = getParentBlock(rootBlockClientId, "core/block");
		if (!rootBlock && blockID === "") {
			setAttributes({
				blockID: block.clientId,
				...(rootSelectedIcon !== "check"
					? { selectedIcon: rootSelectedIcon }
					: {}),
				...(rootIconSource !== "fontawesome"
					? { iconSource: rootIconSource }
					: {}),
				...(rootCustomIconSVG ? { customIconSVG: rootCustomIconSVG } : {}),
				...(rootIconColor !== "#000000" ? { iconColor: rootIconColor } : {}),
				...(rootIconSize !== 5 ? { iconSize: rootIconSize } : {}),
				...(rootFontSize > 0 ? { fontSize: rootFontSize } : {}),
			});
		}
	}, [
		block?.clientId,
		blockID,
		rootBlockClientId,
		rootSelectedIcon,
		rootIconSource,
		rootCustomIconSVG,
		rootIconColor,
		rootIconSize,
		rootFontSize,
	]);

	//Enter splits an item through "splitting" in block.json, and the new item copies
	//every attribute but the text, blockID too; two items with one blockID share their
	//styles, so the copy takes an id of its own
	useUniqueBlockID(blockID, block?.clientId, rootBlockClientId, setAttributes);

	const styleClipboard = createStyleClipboard(
		"ub_styled_list_item_copied_style",
		[
			"iconSize",
			"iconColor",
			"selectedIcon",
			"fontSize",
			"padding",
			"margin",
			"itemTextColor",
			"itemBackgroundColor",
			"itemFontFamily",
			"itemFontSize",
			"itemFontAppearance",
			"itemLineHeight",
			"itemLetterSpacing",
			"itemTextDecoration",
			"itemTextTransform",
		],
	);

	const itemFontStyle = itemFontAppearance?.fontStyle || "";
	const itemFontWeight = itemFontAppearance?.fontWeight || "";
	function outdentItem() {
		//outdents current item by default, but should also allow outdenting other list item blocks

		const ancestorItemsAndLists = getBlockParents(
			listRootClientId,
			true,
		).filter((b) =>
			["ub/styled-list", "ub/styled-list-item"].includes(getBlock(b).name),
		);

		if (ancestorItemsAndLists.length > 1) {
			moveBlocksToPosition(
				[block.clientId],

				listRootClientId, //get block id of parent list block

				ancestorItemsAndLists[1], //get block id of parent list of current parent list block

				getBlockIndex(ancestorItemsAndLists[0]) + 1, //ensure indented item moves to just after the parent item of the parent list
			);

			if (currentBlockIndex < listRoot.innerBlocks.length - 1) {
				const itemBlocksToTransfer = listRoot.innerBlocks
					.slice(currentBlockIndex + 1, listRoot.innerBlocks.length)
					.map((ib) => ib.clientId);

				if (block.innerBlocks.length > 0) {
					moveBlocksToPosition(
						itemBlocksToTransfer,

						parentListId,

						blockTarget.innerBlocks[0].clientId,

						blockTarget.innerBlocks[0].clientId.length,
					);
				} else {
					if (itemBlocksToTransfer.length === listRoot.innerBlocks.length - 1) {
						//descendant-less first item of list gets outdented

						moveBlocksToPosition(
							[listRootClientId],
							ancestorItemsAndLists[0],
							block.clientId,
							0,
						);
					} else {
						///middle item of list gets outdented

						insertBlock(
							createBlock("ub/styled-list", {}, []),
							0,
							block.clientId,
						);

						setTimeout(() => {
							moveBlocksToPosition(
								itemBlocksToTransfer,

								listRootClientId,

								getBlock(block.clientId).innerBlocks[0].clientId,

								0,
							);
						}, 20);
					}
				}
			}

			if (getBlock(listRootClientId).innerBlocks.length === 0) {
				//fresh value needed, do not substitute with listRoot
				removeBlock(listRootClientId);
			}
		}
	}

	const rootIcon = listRoot?.attributes?.selectedIcon;
	return (
		<div {...blockProps}>
			<InspectorControls>
				<PanelBody title={__("Icon", "ultimate-blocks")} initialOpen={true}>
					<RadioControl
						label={__("Icon Source", "ultimate-blocks")}
						selected={iconSource || "fontawesome"}
						options={[
							{
								label: __("Icon Library", "ultimate-blocks"),
								value: "fontawesome",
							},
							{
								label: __("Custom SVG", "ultimate-blocks"),
								value: "custom",
							},
						]}
						onChange={(value) => {
							setAttributes({ iconSource: value });
						}}
					/>

					{iconSource === "custom" ? (
						<>
							<TextareaControl
								label={__("Custom SVG Code", "ultimate-blocks")}
								value={customIconSVG || ""}
								onChange={(value) => {
									setAttributes({ customIconSVG: value });
								}}
								placeholder={__(
									"Paste your SVG code here...",
									"ultimate-blocks",
								)}
								rows={8}
								help={__(
									"Paste the complete SVG markup for your custom icon.",
									"ultimate-blocks",
								)}
							/>
							{customIconSVG && isValidSVG(customIconSVG) && (
								<div
									style={{
										marginTop: "10px",
										padding: "10px",
										border: "1px solid #ddd",
										borderRadius: "4px",
										textAlign: "center",
									}}
								>
									<p style={{ marginBottom: "5px", fontSize: "12px" }}>
										{__("Preview:", "ultimate-blocks")}
									</p>
									<div
										style={{
											width: `${iconSize * 10}px`,
											height: `${iconSize * 10}px`,
											margin: "0 auto",
											display: "inline-flex",
											alignItems: "center",
											justifyContent: "center",
										}}
										dangerouslySetInnerHTML={{ __html: customIconSVG }}
									/>
								</div>
							)}
							{customIconSVG && !isValidSVG(customIconSVG) && (
								<Notice status="error" isDismissible={false}>
									{__(
										"The SVG code is not valid. Please check your markup.",
										"ultimate-blocks",
									)}
								</Notice>
							)}
						</>
					) : (
						<IconControl
							selectedIcon={selectedIcon}
							label={__("Icon", "ultimate-blocks")}
							onIconSelect={(newIcon) => {
								if (newIcon) {
									setAttributes({ selectedIcon: newIcon });
								} else {
									setAttributes({ selectedIcon: "" });
								}
							}}
						/>
					)}

					<RangeControl
						value={iconSize}
						onChange={(iconSize) => {
							setAttributes({ iconSize });
						}}
						min={1}
						max={10}
					/>
				</PanelBody>
			</InspectorControls>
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
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="color">
				<ColorSettings
					label={__("Icon Color", "ultimate-blocks")}
					attrKey="iconColor"
				/>
				<ColorSettings
					label={__("Item Text Color", "ultimate-blocks")}
					attrKey="itemTextColor"
				/>
				<ColorSettings
					label={__("Item Background Color", "ultimate-blocks")}
					attrKey="itemBackgroundColor"
				/>
			</InspectorControls>
			<InspectorControls group="typography">
				<FontFamilyControl
					attrKey="itemFontFamily"
					label={__("Font Family", "ultimate-blocks")}
				/>
				<CustomFontSizePicker
					attrKey="itemFontSize"
					label={__("Font Size", "ultimate-blocks")}
				/>
				<FontAppearanceControl
					attrKey="itemFontAppearance"
					label={__("Appearance", "ultimate-blocks")}
				/>
				<LineHeightControl
					attrKey="itemLineHeight"
					label={__("Line Height", "ultimate-blocks")}
				/>
				<LetterSpacingControl
					attrKey="itemLetterSpacing"
					label={__("Letter Spacing", "ultimate-blocks")}
				/>
				<TextDecorationControl
					attrKey="itemTextDecoration"
					label={__("Decoration", "ultimate-blocks")}
				/>
				<TextTransformControl
					attrKey="itemTextTransform"
					label={__("Text Transform", "ultimate-blocks")}
				/>
			</InspectorControls>
			<BlockControls>
				<GenericStyleControl
					attributes={attributes}
					setAttributes={setAttributes}
					clipboard={styleClipboard}
					blockName="Styled List Item"
				/>
			</BlockControls>
			<BlockControls>
				{/* only toolbar items may sit in the block toolbar, a plain Button is deprecated since WP 5.6 (console: "Using custom components as toolbar controls is deprecated") */}
				<ToolbarGroup>
					<ToolbarButton
						icon="editor-outdent"
						label={__("Outdent", "ultimate-blocks")}
						disabled={
							getBlockParentsByBlockName(block.clientId, [
								"ub/styled-list-item",
							]).length === 0
						}
						onClick={outdentItem}
					/>
					<ToolbarButton
						icon="editor-indent"
						label={__("Indent", "ultimate-blocks")}
						disabled={currentBlockIndex === 0}
						onClick={() => {
							if (
								getBlock(getPreviousBlockClientId(block.clientId)).innerBlocks
									.length === 0
							) {
								insertBlock(
									createBlock("ub/styled-list", {}, []),
									0,
									getPreviousBlockClientId(block.clientId),
								);
							}

							setTimeout(() => {
								moveBlocksToPosition(
									[block.clientId],

									listRootClientId, //get block id of parent list block

									getBlock(getPreviousBlockClientId(block.clientId))
										.innerBlocks[0].clientId, //get block id of newly-created list subblock

									getBlock(getPreviousBlockClientId(block.clientId))
										.innerBlocks[0].innerBlocks.length, //ensure indented item moves to bottom of destination list
								);
							}, 20);
						}}
					/>
				</ToolbarGroup>
			</BlockControls>
			<li
				className="ub_styled_list_item"
				style={{
					// Old lists may still carry the pixel size of the removed
					// "Customize font size" control; the frontend keeps it too.
					...(fontSize > 0 ? { fontSize: `${fontSize}px` } : {}),
					...(itemTextColor ? { color: itemTextColor } : {}),
					...(itemBackgroundColor
						? { backgroundColor: itemBackgroundColor }
						: {}),
					...(itemFontFamily ? { fontFamily: itemFontFamily } : {}),
					...(itemFontSize ? { fontSize: itemFontSize } : {}),
					...(itemFontStyle ? { fontStyle: itemFontStyle } : {}),
					...(itemFontWeight ? { fontWeight: itemFontWeight } : {}),
					...(itemLineHeight ? { lineHeight: itemLineHeight } : {}),
					...(itemLetterSpacing ? { letterSpacing: itemLetterSpacing } : {}),
					...(itemTextDecoration ? { textDecoration: itemTextDecoration } : {}),
					...(itemTextTransform ? { textTransform: itemTextTransform } : {}),
				}}
				id={`ub-styled-list-item-${blockID}`}
			>
				<div className="ub_list_item_content">
					<span className="ub_list_item_icon">
						{iconSource === "custom" &&
						customIconSVG &&
						isValidSVG(customIconSVG) ? (
							<div
								style={{
									width: `${(4 + iconSize) / 10}em`,
									height: `${(4 + iconSize) / 10}em`,
									display: "inline-flex",
									alignItems: "center",
									justifyContent: "center",
								}}
								dangerouslySetInnerHTML={{ __html: customIconSVG }}
							/>
						) : (
							selectedIcon && (
								<svg
									width={`${(4 + iconSize) / 10}em`}
									height={`${(4 + iconSize) / 10}em`}
									xmlns="http://www.w3.org/2000/svg"
									viewBox={`0 0 ${
										allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[0]
									} ${allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[1]}`}
								>
									<path
										fill={iconColor}
										d={allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[4]}
									></path>
								</svg>
							)
						)}
					</span>
					<RichText
						tagName="span"
						value={itemText}
						className="ub_list_item_text"
						placeholder={"List item"}
						keepPlaceholderOnFocus={true}
						onChange={(itemText) => setAttributes({ itemText })}
						identifier="itemText"
						//the onSplit prop of RichText is deprecated since WP 6.4 (console: "wp.blockEditor.RichText onSplit prop is deprecated"), and WordPress has not called it since then;
						//Enter splits the item through "splitting" in block.json
						onReplace={(replacements) => {
							let replacementBlocks = [...replacements];
							replacementBlocks[replacementBlocks.length - 1].innerBlocks =
								block.innerBlocks;

							replaceBlocks(block.clientId, replacementBlocks);
						}}
						onMerge={(mergeWithNext) => {
							if (mergeWithNext) {
								let targetBlock = "";

								if (block.innerBlocks.length > 0) {
									targetBlock = block.innerBlocks[0].innerBlocks[0].clientId;

									//move is being performed correctly, but a clone of moved block remains for some reasons
									moveBlocksToPosition(
										[targetBlock], //present
										block.innerBlocks[0].clientId, //present
										listRootClientId, //
										currentBlockIndex + 1, //get target position
									);

									if (
										getBlock(block.clientId).innerBlocks[0].innerBlocks.length >
										0
									) {
										moveBlocksToPosition(
											[block.innerBlocks[0].clientId], //present
											block.clientId, //present
											targetBlock, //
											0, //get target position
										);
									} else {
										removeBlock(
											getBlock(block.clientId).innerBlocks[0].clientId,
										);
									}
								} else {
									const findNextItem = (id, ancestors) => {
										if (
											getBlockIndex(id) + 1 <
											getBlock(ancestors[0]).innerBlocks.length
										) {
											return getBlock(ancestors[0]).innerBlocks[
												getBlockIndex(id) + 1
											].clientId;
										} else {
											if (ancestors.length === 1) {
												return "";
											} else {
												return findNextItem(ancestors[1], ancestors.slice(2));
											}
										}
									};

									targetBlock = findNextItem(
										block.clientId,
										getBlockParents(block.clientId, true).filter((b) =>
											["ub/styled-list", "ub/styled-list-item"].includes(
												getBlock(b).name,
											),
										),
									);

									if (![null, ""].includes(targetBlock)) {
										const parentLists = getBlockParents(
											block.clientId,
											true,
										).filter((b) => getBlock(b).name === "ub/styled-list");

										if (
											getBlock(parentLists[0]).innerBlocks.filter(
												(i) => i.clientId === targetBlock,
											).length > 0 ||
											getBlock(
												parentLists[parentLists.length - 1],
											).innerBlocks.filter((i) => i.clientId === targetBlock)
												.length > 0
										) {
											updateBlockAttributes(block.clientId, {
												itemText:
													itemText + getBlock(targetBlock).attributes.itemText,
											});

											//outdent child blocks, merge only with blocks on the same level

											if (getBlock(targetBlock).innerBlocks.length > 0) {
												if (targetBlock === getNextBlockClientId()) {
													moveBlocksToPosition(
														[getBlock(targetBlock).innerBlocks[0].clientId], //present
														targetBlock, //source
														block.clientId, //destination
														0, //get target position
													);
												} else {
													const targetListItem = getBlock(
														getPreviousBlockClientId(targetBlock),
													);

													moveBlocksToPosition(
														getBlock(
															targetBlock,
														).innerBlocks[0].innerBlocks.map(
															(ib) => ib.clientId,
														),
														getBlock(targetBlock).innerBlocks[0].clientId,
														targetListItem.innerBlocks[0].clientId,
														targetListItem.innerBlocks[0].innerBlocks.length,
													);
												}
											}

											removeBlock(targetBlock);
										}
									}
								}
							} else {
								if (currentBlockIndex > 0) {
									const findLastDescendant = (id) => {
										const ib = getBlock(id).innerBlocks;

										if (getBlock(id).innerBlocks.length === 0) {
											return id;
										} else {
											return findLastDescendant(ib[ib.length - 1].clientId);
										}
									};

									const targetBlock = findLastDescendant(
										getPreviousBlockClientId(),
									);

									updateBlockAttributes(targetBlock, {
										itemText:
											getBlock(targetBlock).attributes.itemText + itemText,
									});

									if (block.innerBlocks.length > 0) {
										moveBlocksToPosition(
											block.innerBlocks.map((ib) => ib.clientId),
											block.clientId,
											targetBlock,
											getBlock(targetBlock).innerBlocks.length,
										);
									}

									removeBlock(block.clientId);
								} else {
									outdentItem();
								}
							}

							return mergeWithNext;
						}}
					/>
				</div>
			</li>

			<InnerBlocks
				template={[]} //initial content
				templateLock={false}
				allowedBlocks={["ub/styled-list"]}
				renderAppender={false}
			/>
			{/* {rootIcon !== selectedIcon && selectedIcon !== "" && (
				<style
					dangerouslySetInnerHTML={{
						__html: `#ub-styled-list-item-${blockID}::before{
					top: ${iconSize >= 5 ? 3 : iconSize < 3 ? 2 : 0}px !important;
					height:${(4 + iconSize) / 10}em !important;
					width:${(4 + iconSize) / 10}em !important;
					background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${
						allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[0]
					} ${
						allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[1]
					}' color='${
						iconColor ? `%23${iconColor.slice(1)}` : "inherit"
					}'><path fill='currentColor' d='${
						allIcons[`fa${dashesToCamelcase(selectedIcon)}`].icon[4]
					}'></path></svg>") !important;
						}
					`,
					}}
				/>
			)} */}
		</div>
	);
}

export default EditorComponent;
