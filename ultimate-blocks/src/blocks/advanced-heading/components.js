import "./formats/register-formats";
import fontsList from "./fonts";
import { useSelect } from "@wordpress/data";
import {
	textTransformOptions,
	fontWeightOptions,
	fontFamilyOptions,
} from "./settings-options";
import { h1Icon, h2Icon, h3Icon, h4Icon, h5Icon, h6Icon } from "./icons";
import { CustomToggleGroupControl, SpacingControl } from "../components";
import { generateStyles, getSpacingCss } from "../utils/styling-helpers";
import { getParentBlock } from "../../common";
import { isNumber } from "lodash";
import { __ } from "@wordpress/i18n";
import {
	InspectorControls,
	BlockControls,
	PanelColorSettings,
	RichText,
	useBlockProps,
	AlignmentToolbar,
} from "@wordpress/block-editor";
import {
	PanelBody,
	Button,
	RangeControl,
	SelectControl,
	ToolbarGroup,
	ToolbarDropdownMenu,
} from "@wordpress/components";
import { createRef, useEffect } from "@wordpress/element";
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";

/*
 * The editor saves the theme's computed font stack (for example
 * "Manrope, sans-serif") when no font is picked, and "Default" means the theme
 * font. Only a single family name is a Google font. Same rule as
 * ub_advanced_heading_google_font() in src/init.php.
 */
const isGoogleFont = (font) => !!font && font !== "Default" && !font.includes(",");

// CSS font-family value: a font stack is used as it is, a single family name
// with spaces is quoted, and "Default" leaves the theme font in place.
const headingFontFamily = (font) => {
	if (!font || font === "Default") {
		return null;
	}
	return isGoogleFont(font) && font.includes(" ") ? `'${font}'` : font;
};

const AdvancedHeadingEdit = ({
	attributes,
	setAttributes,
	onReplace,
	clientId,
}) => {
	const {
		blockID,
		content,
		level,
		alignment,
		textColor,
		backgroundColor,
		fontSize,
		textTransform,
		letterSpacing,
		fontFamily,
		fontWeight,
		lineHeight,
		padding,
		margin,
	} = attributes;

	const { block, rootBlockClientId } = useSelect((select) => {
		const { getBlock, getBlockRootClientId } =
			select("core/block-editor") || select("core/editor");
		const block = getBlock(clientId);
		const rootBlockClientId = getBlockRootClientId(block.clientId);

		return {
			block,
			rootBlockClientId,
		};
	});
	/* set default values for the style attributes */
	const elementRef = createRef();
	useEffect(() => {
		if (elementRef.current) {
			if (!fontSize) {
				let defaultFontSize = getComputedStyle(elementRef.current).fontSize;
				setAttributes({ fontSize: parseInt(defaultFontSize) });
			}

			if (!fontFamily) {
				let defaultFontFamily = getComputedStyle(elementRef.current).fontFamily;
				setAttributes({ fontFamily: defaultFontFamily });
			}

			if (!lineHeight) {
				let defaultLineHeight = getComputedStyle(elementRef.current).lineHeight;
				setAttributes({ lineHeight: parseInt(defaultLineHeight) });
			}
			if (blockID === "") {
				setAttributes({ blockID: block.clientId, level: "h2" });
			} else {
				if (!level) {
					setAttributes({ level: "h1" });
				}
			}
		}
	}, [elementRef]);
	useEffect(() => {
		const rootBlock = getParentBlock(rootBlockClientId, "core/block");
		if (!rootBlock) {
			setAttributes({ blockID: block.clientId });
		}
	}, [block?.clientId]);
	const paddingObj = getSpacingCss(padding);
	const marginObj = getSpacingCss(margin);

	// Clean up the content from img and script tags.
	useEffect(() => {
		const imgTagRegex = /<img[^>]+>/i;
		const imgTagCleaned = content.replace(imgTagRegex, "");

		const scriptTagRegex = /<script[^>]*?>.*?<\/script>/is;
		const allCleaned = imgTagCleaned.replace(scriptTagRegex, "");

		setAttributes({ content: allCleaned });
	}, []);

	const headingIcons = [h1Icon, h2Icon, h3Icon, h4Icon, h5Icon, h6Icon];
	const styles = {
		paddingTop: paddingObj?.top,
		paddingRight: paddingObj?.right,
		paddingBottom: paddingObj?.bottom,
		paddingLeft: paddingObj?.left,
		marginTop: marginObj?.top,
		marginRight: marginObj?.right,
		marginBottom: marginObj?.bottom,
		marginLeft: marginObj?.left,
		textAlign: alignment,
		color: textColor,
		backgroundColor,
		fontSize: fontSize ? `${fontSize}px` : null,
		letterSpacing: isNumber(letterSpacing) ? `${letterSpacing}px` : "",
		textTransform,
		fontFamily: headingFontFamily(fontFamily),
		fontWeight,
		lineHeight: lineHeight ? `${lineHeight}px` : null,
	};

	const styleClipboard = createStyleClipboard(
		"ub_advanced_heading_copied_style",
		[
			"alignment",
			"textColor",
			"backgroundColor",
			"fontSize",
			"letterSpacing",
			"textTransform",
			"fontFamily",
			"fontWeight",
			"lineHeight",
			"highlightBgColor",
			"padding",
			"margin",
		],
	);
	return (
		<div {...useBlockProps()}>
			<InspectorControls group="settings">
				<PanelBody title={__("General", "ultimate-blocks")} intialOpen={true}>
					{/* CustomToggleGroupControl replaces ButtonGroup, deprecated since WP 6.8 (console: "wp.components.ButtonGroup is deprecated") */}
					<CustomToggleGroupControl
						isBlock
						label={__("Heading Level", "ultimate-blocks")}
						value={level}
						onChange={(value) => {
							setAttributes({
								level: value,
								fontSize: 0,
								lineHeight: 0,
							});
						}}
						options={headingIcons.map((h, i) => ({
							value: `h${i + 1}`,
							icon: h,
							label: `H${i + 1}`,
						}))}
					/>
					<p>{__("Heading Alignment", "ultimate-blocks")}</p>
					<AlignmentToolbar
						value={alignment}
						onChange={(alignment) => setAttributes({ alignment })}
						isCollapsed={false}
					/>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<PanelBody title={__("Colors", "ultimate-blocks")} initialOpen={true}>
					<PanelColorSettings
						title={__("Heading Colors", "ultimate-blocks")}
						colorSettings={[
							{
								value: textColor,
								onChange: (textColor) => setAttributes({ textColor }),
								label: __("Heading Text Color", "ultimate-blocks"),
							},
							{
								value: backgroundColor,
								onChange: (backgroundColor) =>
									setAttributes({ backgroundColor }),
								label: __("Heading Background Color", "ultimate-blocks"),
							},
						]}
					/>
				</PanelBody>
				<PanelBody
					title={__("Typography", "ultimate-blocks")}
					initialOpen={false}
				>
					<RangeControl
						label={__("Font Size", "ultimate-blocks")}
						value={fontSize}
						onChange={(fontSize) => setAttributes({ fontSize })}
						min={12}
						max={100}
					/>
					<SelectControl
						label={__("Text Transform", "ultimate-blocks")}
						options={textTransformOptions}
						value={textTransform}
						onChange={(textTransform) => setAttributes({ textTransform })}
					/>
					<SelectControl
						label={__("Font Family", "ultimate-blocks")}
						options={fontFamilyOptions}
						value={fontsList.includes(fontFamily) ? fontFamily : "Default"}
						onChange={(fontFamily) => setAttributes({ fontFamily })} //default doesn't work here
					/>
					<RangeControl
						label={__("Letter Spacing", "ultimate-blocks")}
						value={letterSpacing}
						onChange={(letterSpacing) => setAttributes({ letterSpacing })}
						min={-2}
						max={6}
					/>
					<SelectControl
						label={__("Font Weight", "ultimate-blocks")}
						options={fontWeightOptions}
						value={fontWeight}
						onChange={(fontWeight) => setAttributes({ fontWeight })}
					/>
					<RangeControl
						label={__("Line Height", "ultimate-blocks")}
						value={lineHeight}
						onChange={(lineHeight) => setAttributes({ lineHeight })}
						min={10}
						max={120}
					/>
				</PanelBody>
				<PanelBody
					title={__("Dimension Settings", "ultimate-blocks")}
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
			<BlockControls>
				{/* only toolbar items may sit in the block toolbar, a plain DropdownMenu is deprecated since WP 5.6 (console: "Using custom components as toolbar controls is deprecated") */}
				<ToolbarGroup>
					<ToolbarDropdownMenu
						className="ub_advanced_heading_toolbar_level_selector"
						label={__("Change heading level", "ultimate-blocks")}
						icon={
							headingIcons[
								[...Array(6).keys()].map((a) => `h${a + 1}`).indexOf(level)
							]
						}
					>
						{({ onClose }) => (
							<>
								{headingIcons.map((h, i) => (
									<Button
										icon={h}
										onClick={() => {
											setAttributes({
												level: `h${i + 1}`,
												fontSize: 0,
												lineHeight: 0,
											});
											onClose();
										}}
										key={i}
										isPrimary={level === `h${i + 1}`}
									/>
								))}
							</>
						)}
					</ToolbarDropdownMenu>
				</ToolbarGroup>
				<GenericStyleControl
					attributes={attributes}
					setAttributes={setAttributes}
					clipboard={styleClipboard}
					blockName="Advanced Heading"
				/>
			</BlockControls>
			{isGoogleFont(fontFamily) && (
				<link
					rel="stylesheet"
					href={`https://fonts.googleapis.com/css?family=${fontFamily.replace(/ /g, "+")}`}
				/>
			)}
			<RichText
				ref={elementRef}
				tagName={level || "h2"}
				value={content}
				placeholder={__("Write heading...", "ultimate-blocks")}
				onChange={(value) => setAttributes({ content: value })}
				style={generateStyles(styles)}
				identifier="content"
				//the onSplit prop of RichText is deprecated since WP 6.4 (console: "wp.blockEditor.RichText onSplit prop is deprecated"), and WordPress has not called it since then;
				//Enter splits the heading through "splitting" in block.json
				onReplace={onReplace}
			/>
		</div>
	);
};

export default AdvancedHeadingEdit;
