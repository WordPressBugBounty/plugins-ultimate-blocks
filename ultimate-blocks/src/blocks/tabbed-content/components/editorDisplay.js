import {
	SortableContainer,
	SortableElement,
	SortableHandle,
	arrayMove,
} from "react-sortable-hoc";
import Inspector from "./inspector";
import { Component, useEffect, useState } from "react";
import {
	upgradeButtonLabel,
	mergeRichTextArray,
	getParentBlock,
	useUniqueBlockID,
} from "../../../common";

import { __ } from "@wordpress/i18n";
import { createBlock } from "@wordpress/blocks";
import { dragHandle, plus, closeSmall, Icon } from "@wordpress/icons";
import {
	RichText,
	InnerBlocks,
	BlockControls,
	BlockAlignmentControl,
	useBlockProps,
} from "@wordpress/block-editor";

import { ToolbarGroup, ToolbarButton } from "@wordpress/components";
import {
	generateStyles,
	getSpacingCss,
	getSpacingStyles,
	getSpacingPresetCssVar,
} from "../../utils/styling-helpers";
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";

/**
 * Typography and padding of a tab title, shared by the tab buttons. Every
 * value is left out until the author sets it, so the stylesheet keeps its own.
 *
 * @param {Object} attributes block attributes
 * @return {Object} style object
 */
function getTabTitleStyles(attributes) {
	const padding = getSpacingCss(attributes?.tabButtonsPadding || {});

	return {
		fontSize: attributes?.tabTitleFontSize,
		fontFamily: attributes?.tabTitleFontFamily,
		fontStyle: attributes?.tabTitleFontAppearance?.fontStyle,
		fontWeight: attributes?.tabTitleFontAppearance?.fontWeight,
		paddingTop: padding?.top,
		paddingRight: padding?.right,
		paddingBottom: padding?.bottom,
		paddingLeft: padding?.left,
	};
}

export class OldTabHolder extends Component {
	constructor(props) {
		super(props);
		this.state = { oldArrangement: "" };
	}
	render() {
		const {
			setAttributes,
			attributes,
			isSelected,
			moveBlockToPosition,
			updateBlockAttributes,
			removeBlock,
			selectedBlock,
			selectBlock,
			insertBlock,
			replaceBlock,
		} = this.props;

		const { oldArrangement } = this.state;

		const className = "wp-block-ub-tabbed-content";

		window.ubTabbedContentBlocks = window.ubTabbedContentBlocks || [];

		let block = null;

		for (const bl of window.ubTabbedContentBlocks) {
			if (bl.id === attributes.id) {
				block = bl;
				break;
			}
		}

		if (!block) {
			block = {
				id: window.ubTabbedContentBlocks.length,
				SortableItem: null,
				SortableList: null,
			};
			window.ubTabbedContentBlocks.push(block);
			setAttributes({ id: block.id });
		}

		if (!attributes.tabsTitle) {
			attributes.tabsTitle = [];
		}

		const tabs = this.props.block.innerBlocks;

		const showControls = (type, index) => {
			setAttributes({ activeControl: type + "-" + index });
			setAttributes({ activeTab: index });

			tabs.forEach((tab, i) => {
				updateBlockAttributes(tab.clientId, { isActive: index === i });
			});
		};

		const addTab = (i) => {
			insertBlock(createBlock("ub/tab", {}), i, this.props.block.clientId);
			attributes.tabsTitle[i] = { content: "Tab Title" };
			setAttributes({ tabsTitle: attributes.tabsTitle });

			setAttributes({ activeTab: i });

			showControls("tab-title", i);
		};

		if (attributes.tabsTitle.length === 0) {
			addTab(0);
		}

		const DragHandle = SortableHandle(() => (
			<span className="drag-handle">
				<Icon icon={dragHandle} size={16} />
			</span>
		));

		if (!block.SortableItem) {
			block.SortableItem = SortableElement(
				({ value, i, propz, onChangeTitle, onRemoveTitle, toggleTitle }) => (
					<div
						className={`${className}-tab-title-wrap SortableItem${
							propz.attributes.activeTab === i ? " active" : ""
						}`}
						style={{
							backgroundColor:
								propz.attributes.activeTab === i
									? propz.attributes.theme
									: "initial",
							color:
								propz.attributes.activeTab === i
									? propz.attributes.titleColor
									: "#000000",
						}}
						onClick={() => toggleTitle("tab-title", i)}
					>
						<RichText
							tagName="div"
							className={className + "-tab-title "}
							value={value.content}
							allowedFormats={["core/bold", "core/italic"]}
							isSelected={
								propz.attributes.activeControl === "tab-title-" + i &&
								propz.isSelected
							}
							onChange={(content) => onChangeTitle(content, i)}
							placeholder="Tab Title"
						/>
						<div className="ub-tab-actions">
							<DragHandle />
							<span
								className={
									"remove-tab-icon" +
									(propz.attributes.tabsTitle.length === 1 ? " ub-hide" : "")
								}
								onClick={() => onRemoveTitle(i)}
							>
								<Icon icon={closeSmall} size={15} />
							</span>
						</div>
					</div>
				),
			);
		}

		if (!block.SortableList) {
			block.SortableList = SortableContainer(
				({
					items,
					propz,
					onChangeTitle,
					onRemoveTitle,
					toggleTitle,
					onAddTab,
				}) => (
					<div className={`${className}-tabs-title SortableList`}>
						{items.map((value, index) => (
							<block.SortableItem
								propz={propz}
								key={`item-${index}`}
								i={index}
								index={index}
								value={value}
								onChangeTitle={onChangeTitle}
								onRemoveTitle={onRemoveTitle}
								toggleTitle={toggleTitle}
							/>
						))}
						<div
							className={`${className}-tab-title-wrap`}
							key={propz.attributes.tabsTitle.length}
							onClick={() => onAddTab(propz.attributes.tabsTitle.length)}
						>
							<span className="add-tab-icon">
								<Icon icon={plus} size={20} />
							</span>
						</div>
					</div>
				),
			);
		}

		const newArrangement = JSON.stringify(
			tabs.map((tab) => tab.attributes.index),
		);

		if (newArrangement !== oldArrangement) {
			tabs.forEach((tab, i) =>
				updateBlockAttributes(tab.clientId, {
					index: i,
					isActive: attributes.activeTab === i,
				}),
			);
			this.setState({ oldArrangement: newArrangement });
		}

		if (selectedBlock && selectedBlock.clientId !== this.props.block.clientId) {
			if (
				tabs.filter((innerblock) => innerblock.attributes.isActive).length === 0
			) {
				showControls("tab-title", tabs.length - 1);
			}
			if (
				tabs.filter((tab) => tab.clientId === selectedBlock.clientId).length >
					0 &&
				!selectedBlock.attributes.isActive
			) {
				selectBlock(this.props.block.clientId);
			}
		}

		return [
			isSelected && <Inspector {...{ attributes, setAttributes }} />,
			<div className={className}>
				<button
					onClick={() => {
						const { activeControl, activeTab, theme, titleColor, tabsTitle } =
							this.props.block.attributes;
						replaceBlock(
							this.props.block.clientId,
							createBlock(
								"ub/tabbed-content-block",
								{
									activeControl,
									activeTab,
									theme,
									titleColor,
									tabsTitle: tabsTitle
										.map((title) => title.content)
										.map((title) =>
											Array.isArray(title) ? mergeRichTextArray(title) : title,
										),
								},
								this.props.block.innerBlocks.map((innerBlock, i) =>
									createBlock(
										"ub/tab-block",
										{
											index: i,
											isActive: innerBlock.attributes.isActive,
										},
										innerBlock.innerBlocks,
									),
								),
							),
						);
					}}
				>
					{upgradeButtonLabel}
				</button>
				<div className={`${className}-holder`}>
					<block.SortableList
						axis="x"
						propz={this.props}
						items={attributes.tabsTitle}
						onSortEnd={({ oldIndex, newIndex }) => {
							const titleItems = attributes.tabsTitle.slice(0);

							setAttributes({
								tabsTitle: arrayMove(titleItems, oldIndex, newIndex),
							});

							moveBlockToPosition(
								tabs.filter((tab) => tab.attributes.index === oldIndex)[0]
									.clientId,
								this.props.block.clientId,
								this.props.block.clientId,
								newIndex,
							);

							showControls("tab-title", oldIndex);
							setAttributes({ activeTab: newIndex });
						}}
						useDragHandle={true}
						onChangeTitle={(content, i) => {
							attributes.tabsTitle[i].content = content;
						}}
						onRemoveTitle={(i) => {
							setAttributes({
								tabsTitle: [
									...attributes.tabsTitle.slice(0, i),
									...attributes.tabsTitle.slice(i + 1),
								],
							});

							removeBlock(
								tabs.filter((tab) => tab.attributes.index === i)[0].clientId,
							);

							setAttributes({ activeTab: 0 });
							showControls("tab-title", 0);
						}}
						toggleTitle={showControls}
						onAddTab={addTab}
					/>

					<div className={`${className}-tabs-content`}>
						<InnerBlocks templateLock={false} allowedBlocks={["ub/tab"]} />
					</div>
				</div>
			</div>,
		];
	}
}

export const TabHolder = (props) => {
	// The editor opens on the tab that was shown when the post was saved, so
	// loading the post does not rewrite every tab's isActive. If the saved
	// tabs do not show exactly one tab, the block's active tab is used.
	const [state, setState] = useState(() => {
		const savedTabs = props.block?.innerBlocks ?? [];
		const shownTabs = savedTabs.filter((tab) => tab.attributes.isActive);
		return {
			index: -1,
			oldArrangement: [],
			editorActiveTab:
				shownTabs.length === 1
					? savedTabs.indexOf(shownTabs[0])
					: props.attributes.activeTab,
		};
	});

	const styleClipboard = createStyleClipboard(
		"ub_tabbed_content_copied_style",
		[
			"tabsAlignment",
			"tabsTitleAlignment",
			"tabVertical",
			"tabStyle",
			"align",
			"gap",
			"tabButtonsGap",
			"contentColor",
			"contentBackground",
			"padding",
			"margin",
		],
	);

	const {
		setAttributes,
		attributes,
		isSelected,
		moveBlockToPosition,
		updateBlockAttributes,
		removeBlock,
		selectedBlock,
		selectBlock,
		insertBlock,
		getBlock,
		getClientIdsWithDescendants,
		showIconControls,
		showImageControls,
		TabTitleImageElem,
		TabTitleIconElem,
		checkIsImageSelected,
		checkIsIconSelected,
		proOnSortEnd,
		proOnRemoveTitle,
		isCTAEnabled,
		CTATab,
		tabsSubTitleEnabled,
		TabsSubTitleElem,
		ProGeneralControls,
		ProInspectorControls,
		proTitleClass,
	} = props;
	const { oldArrangement, editorActiveTab } = state;

	let className = "wp-block-ub-tabbed-content";

	window.ubTabbedContentBlocks = window.ubTabbedContentBlocks || [];

	const {
		tabsTitle,
		tabsTitleAlignment,
		useAnchors,
		tabsAnchor,
		activeTab,
		tabsAlignment,
		tabVertical,
		blockID,
		tabStyle,
		padding,
		margin,
		contentColor,
		align,
		contentBackground,
		gap,
	} = attributes;
	let block = null;
	const rootBlock = getParentBlock(props.rootBlockClientId, "core/block");

	// The sortable title components are cached per block in this editor
	// session. They are looked up by clientId, so nothing is saved in the post.
	for (const bl of window.ubTabbedContentBlocks) {
		if (bl.id === props.clientId) {
			block = bl;
			break;
		}
	}

	if (!block) {
		block = {
			id: props.clientId,
			SortableItem: null,
			SortableList: null,
		};
		window.ubTabbedContentBlocks.push(block);
	}

	if (!attributes.tabsTitle) {
		attributes.tabsTitle = [];
	}

	const tabs = props.block.innerBlocks;

	const showControls = (type, index) => {
		setAttributes({ activeControl: `${type}-${index}` });
		setState((s) => ({ ...s, editorActiveTab: index }));

		tabs.forEach((tab, i) => {
			updateBlockAttributes(tab.clientId, { isActive: index === i });
		});
	};

	const addTab = (i) => {
		insertBlock(createBlock("ub/tab-block", {}), i, props.block.clientId);
		setAttributes({
			tabsTitle: [...tabsTitle, `Tab ${i + 1}`],
			tabsTitleAlignment: [...tabsTitleAlignment, "left"],
			tabsAnchor: useAnchors ? [...tabsAnchor, ""] : [],
		});

		showControls("tab-title", i);
	};

	if (attributes.tabsTitle.length === 0) {
		addTab(0);
	}

	const DragHandle = SortableHandle(() => (
		<span className="drag-handle">
			<Icon icon={dragHandle} size={16} />
		</span>
	));
	if (!block.SortableItem) {
		block.SortableItem = SortableElement(
			({ value, i, propz, onChangeTitle, onRemoveTitle, toggleTitle }) => (
				<div
					className={`${className}-tab-title-${
						tabVertical ? "vertical-" : ""
					}wrap SortableItem${
						propz.attributes.activeTab === i ? " active" : ""
					}${proTitleClass ? " " + proTitleClass : ""}`}
					style={generateStyles({
						textAlign: propz.attributes.tabsTitleAlignment[i],
						backgroundColor:
							propz.attributes.tabStyle === "underline"
								? "inherit"
								: propz.attributes.activeTab === i
									? propz.attributes.theme
									: propz.attributes.normalColor || "inherit",
						color:
							propz.attributes.activeTab === i
								? propz.attributes.titleColor || "inherit"
								: propz.attributes.normalTitleColor || "inherit",
						borderBottom:
							propz.attributes.activeTab === i &&
							propz.attributes.tabStyle === "underline"
								? `5px solid ${propz.attributes.titleColor || "inherit"}`
								: null,
						borderTopLeftRadius:
							propz.attributes.tabButtonsBorderRadius?.topLeft,
						borderTopRightRadius:
							propz.attributes.tabButtonsBorderRadius?.topRight,
						borderBottomLeftRadius:
							propz.attributes.tabButtonsBorderRadius?.bottomLeft,
						borderBottomRightRadius:
							propz.attributes.tabButtonsBorderRadius?.bottomRight,
						marginRight: tabVertical
							? undefined
							: getSpacingPresetCssVar(
									propz.attributes.tabButtonsGap?.all,
								),
						...getTabTitleStyles(propz.attributes),
					})}
					onClick={(e) => {
						toggleTitle("tab-title", i);
						checkIsImageSelected && checkIsImageSelected(e);
						checkIsIconSelected && checkIsIconSelected(e);
					}}
				>
					{TabTitleImageElem && <TabTitleImageElem i={i} {...propz} />}
					{TabTitleIconElem && <TabTitleIconElem i={i} {...propz} />}
					<RichText
						tagName="div"
						className={`${className}-tab-title`}
						value={value}
						allowedFormats={["core/bold", "core/italic"]}
						isSelected={
							propz.attributes.activeControl === `tab-title-${i}` &&
							propz.isSelected
						}
						onChange={(content) => onChangeTitle(content, i)}
						placeholder={`Tab ${i + 1}`}
					/>
					{propz?.tabsSubTitleEnabled && <TabsSubTitleElem i={i} {...propz} />}
					<div
						className={`ub-tab-actions${
							propz.attributes.tabsTitle.length === 1 ? " ub-hide" : ""
						}`}
					>
						<DragHandle />
						<span
							className="remove-tab-icon"
							onClick={() => onRemoveTitle(i)}
						>
							<Icon icon={closeSmall} size={15} />
						</span>
					</div>
				</div>
			),
		);
	}

	if (!block.SortableList) {
		block.SortableList = SortableContainer(
			({
				items,
				propz,
				onChangeTitle,
				onRemoveTitle,
				toggleTitle,
				onAddTab,
			}) => (
				<div
					className={`${className}-tabs-title${
						propz.attributes.tabVertical ? "-vertical-tab" : ""
					} SortableList`}
					style={{
						justifyContent:
							propz.attributes.tabsAlignment === "center"
								? "center"
								: `flex-${
										propz.attributes.tabsAlignment === "left" ? "start" : "end"
									}`,
					}}
					useWindowAsScrollContainer={true}
				>
					{items.map((value, index) => (
						<block.SortableItem
							propz={propz}
							key={`item-${index}`}
							i={index}
							index={index}
							value={value}
							onChangeTitle={onChangeTitle}
							onRemoveTitle={onRemoveTitle}
							toggleTitle={toggleTitle}
						/>
					))}
					<div
						className={`${className}-tab-title-${
							attributes.tabVertical ? "vertical-" : ""
						}wrap`}
						key={propz.attributes.tabsTitle.length}
						onClick={() => onAddTab(propz.attributes.tabsTitle.length)}
					>
						<span className="add-tab-icon">
							<Icon icon={plus} size={20} />
						</span>
					</div>
				</div>
			),
		);
	}

	const newArrangement = tabs.map((tab) => tab.attributes.index);

	if (!newArrangement.every((i, j) => i === oldArrangement[j]) && !rootBlock) {
		tabs.forEach((tab, i) => {
			const isActive = editorActiveTab === i;
			if (tab.attributes.index !== i || tab.attributes.isActive !== isActive) {
				updateBlockAttributes(tab.clientId, { index: i, isActive });
			}
		});
		setState((s) => ({ ...s, oldArrangement: newArrangement }));
	}

	if (selectedBlock && selectedBlock.clientId !== props.block.clientId) {
		if (
			tabs.filter((innerblock) => innerblock.attributes.isActive).length === 0
		) {
			showControls("tab-title", tabs.length - 1);
		}
		if (
			tabs.filter((tab) => tab.clientId === selectedBlock.clientId).length >
				0 &&
			!selectedBlock.attributes.isActive
		) {
			selectBlock(props.block.clientId);
		}
	}

	useEffect(() => {
		if (blockID === "" && props.clientId) {
			setAttributes({ blockID: props.clientId });
		}
	}, []);
	useUniqueBlockID(
		blockID,
		props.clientId,
		props.rootBlockClientId,
		setAttributes,
	);
	useEffect(() => {
		const { attributes, setAttributes } = props;
		const { tabsTitle, tabsTitleAlignment, tabsAnchor, useAnchors } =
			attributes;

		if (tabsTitle.length !== tabsTitleAlignment.length) {
			setAttributes({
				tabsTitleAlignment: Array(tabsTitle.length).fill("center"),
			});
		}

		if (useAnchors && tabsTitle.length > tabsAnchor.length) {
			setAttributes({
				tabsAnchor: tabsAnchor.concat(
					Array(tabsTitle.length - tabsAnchor.length).fill(""),
				),
			});
		}
	}, []);
	const blockGap = getSpacingPresetCssVar(gap?.all) ?? "";

	let styles = {
		...getSpacingStyles(padding, margin),
		gap: blockGap,
	};
	const blockProps = useBlockProps({
		className: `${className}${tabStyle === "tabs" ? "" : `-${tabStyle}`} ${className}-holder ${
			attributes.tabVertical ? "vertical-holder" : ""
		}${attributes.showBorder === false ? " ub-tabs-no-border" : ""}`,
		style: generateStyles(styles),
	});
	const tabContentsStyles = generateStyles({
		borderTopLeftRadius: attributes.tabContentsBorderRadius?.topLeft,
		borderTopRightRadius: attributes.tabContentsBorderRadius?.topRight,
		borderBottomLeftRadius: attributes.tabContentsBorderRadius?.bottomLeft,
		borderBottomRightRadius: attributes.tabContentsBorderRadius?.bottomRight,
		color: contentColor,
		backgroundColor: contentBackground,
		fontSize: attributes.contentFontSize,
		fontFamily: attributes.contentFontFamily,
		fontStyle: attributes.contentFontAppearance?.fontStyle,
		fontWeight: attributes.contentFontAppearance?.fontWeight,
	});

	return (
		<>
			{isSelected && (
				<>
					<BlockControls group="block">
						<GenericStyleControl
							attributes={attributes}
							setAttributes={setAttributes}
							clipboard={styleClipboard}
							blockName="Tabs (UB)"
						/>
						<BlockAlignmentControl
							value={align}
							controls={["wide", "full"]}
							onChange={(value) => setAttributes({ align: value })}
						/>
					</BlockControls>
					<BlockControls>
						<ToolbarGroup>
							{["left", "center", "right"].map((a) => (
								<ToolbarButton key={a}
									icon={`editor-align${a}`}
									label={__(`Align Tab Title ${a[0].toUpperCase() + a.slice(1)}`)}
									isActive={tabsTitleAlignment[editorActiveTab] === a}
									onClick={() =>
										setAttributes({
											tabsTitleAlignment: [
												...tabsTitleAlignment.slice(0, editorActiveTab),
												a,
												...tabsTitleAlignment.slice(editorActiveTab + 1),
											],
										})
									}
								/>
							))}
						</ToolbarGroup>
						<ToolbarGroup>
							{["left", "center", "right"].map((a) => (
								<ToolbarButton key={a}
									icon={`align-${a}`}
									label={__(`Align Tabs ${a[0].toUpperCase() + a.slice(1)}`)}
									onClick={() => setAttributes({ tabsAlignment: a })}
								/>
							))}
						</ToolbarGroup>
					</BlockControls>
				</>
			)}
			{isSelected && (
				<Inspector
					showIconControls={showIconControls}
					showImageControls={showImageControls}
					{...{
						attributes,
						setAttributes,
						ProGeneralControls,
						ProInspectorControls,
						showControls,
						editorActiveTab,
						clientId: props.clientId,
					}}
				/>
			)}
			<div {...blockProps}>
				<div
					className={`${className}-tab-holder ${
						attributes.tabVertical ? "vertical-tab-width" : ""
					}`}
				>
					<block.SortableList
						axis={attributes.tabVertical ? "y" : "x"}
						propz={{
							...props,
							attributes: { ...attributes, activeTab: editorActiveTab },
						}}
						items={attributes.tabsTitle}
						onSortEnd={({ oldIndex, newIndex }) => {
							const titleItems = attributes.tabsTitle.slice(0);
							const alignments = attributes.tabsTitleAlignment.slice(0);

							// Keep activeTab pointing to the same tab content after reorder
							let newActiveTab = activeTab;
							if (activeTab === oldIndex) {
								newActiveTab = newIndex;
							} else if (oldIndex < activeTab && activeTab <= newIndex) {
								newActiveTab = activeTab - 1;
							} else if (newIndex <= activeTab && activeTab < oldIndex) {
								newActiveTab = activeTab + 1;
							}

							setAttributes({
								tabsTitle: arrayMove(titleItems, oldIndex, newIndex),
								tabsTitleAlignment: arrayMove(alignments, oldIndex, newIndex),
								activeControl: `tab-title-${newIndex}`,
								activeTab: newActiveTab,
							});

							moveBlockToPosition(
								tabs.filter((tab) => tab.attributes.index === oldIndex)[0]
									.clientId,
								props.block.clientId,
								props.block.clientId,
								newIndex,
							);

							setState((s) => ({ ...s, editorActiveTab: newIndex }));
							tabs.forEach((tab, i) => {
								updateBlockAttributes(tab.clientId, {
									isActive: oldIndex === i,
								});
							});
							proOnSortEnd && proOnSortEnd();
						}}
						onRemoveTitle={(i) => {
							setAttributes({
								tabsTitle: [...tabsTitle.slice(0, i), ...tabsTitle.slice(i + 1)],
								tabsTitleAlignment: [
									...tabsTitleAlignment.slice(0, i),
									...tabsTitleAlignment.slice(i + 1),
								],
								activeTab: 0,
								tabsAnchor: useAnchors
									? [...tabsAnchor.slice(0, i), ...tabsAnchor.slice(i + 1)]
									: [],
							});

							removeBlock(
								tabs.filter((tab) => tab.attributes.index === i)[0].clientId,
							);

							showControls("tab-title", 0);
							proOnRemoveTitle && proOnRemoveTitle(i);
						}}
						onAddTab={addTab}
						toggleTitle={showControls}
						useDragHandle={true}
						onChangeTitle={(content, i) => {
							setAttributes({
								tabsTitle: [
									...attributes.tabsTitle.slice(0, i),
									content,
									...attributes.tabsTitle.slice(i + 1),
								],
							});
						}}
					/>
				</div>
				<div
					className={`${className}-tabs-content ${
						props.attributes.tabVertical ? "vertical-content-width" : ""
					}`}
					style={generateStyles(tabContentsStyles)}
				>
					{isCTAEnabled && isCTAEnabled ? (
						CTATab && CTATab
					) : (
						<InnerBlocks
							templateLock={false}
							allowedBlocks={["ub/tab-block"]}
							template={[["ub/tab-block"]]}
						/>
					)}
				</div>
			</div>
		</>
	);
};
