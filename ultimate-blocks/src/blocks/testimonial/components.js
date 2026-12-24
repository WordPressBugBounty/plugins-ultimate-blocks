const { __ } = wp.i18n;
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";

const {
	RichText,
	BlockControls,
	MediaUpload,
	InspectorControls,
} = wp.blockEditor || wp.editor;

const { Button, PanelBody, RangeControl, ToolbarGroup, ToolbarButton } =
	wp.components;
import { ColorSettings, SpacingControl } from "../components";
import { generateStyles, getSpacingStyles } from "../utils/styling-helpers";

import icons from "./icons";

export const blockControls = (props) => {
	const { setAttributes, setState, editable, activeAlignment, attributes } =
		props;

	const styleClipboard = createStyleClipboard("ub_testimonial_copied_style", [
		"textAlign",
		"authorAlign",
		"authorRoleAlign",
		"imgURL",
		"backgroundColor",
		"textColor",
		"textSize",
		"padding",
		"margin",
	]);

	return (
		<>
			<BlockControls>
				<GenericStyleControl
					attributes={attributes}
					setAttributes={setAttributes}
					clipboard={styleClipboard}
					blockName="Testimonial"
				/>
			</BlockControls>
			<BlockControls>
				<ToolbarGroup>
					{["left", "center", "right", "justify"]
						.slice(0, editable.indexOf("text") > 0 ? 4 : 3)
						.map((a, index) => (
							<ToolbarButton key={index}
								icon={`editor-${a === "justify" ? a : "align" + a}`}
								label={__(
									(a !== "justify" ? "Align " : "") +
										a[0].toUpperCase() +
										a.slice(1),
								)}
								isActive={a === activeAlignment}
								onClick={() => {
									switch (editable) {
										case "testimonial_text":
											setAttributes({ textAlign: a });
											setState({ activeAlignment: a });
											break;
										case "author":
											setAttributes({ authorAlign: a });
											setState({ activeAlignment: a });
											break;
										case "author_role":
											setAttributes({ authorRoleAlign: a });
											setState({ activeAlignment: a });
											break;
									}
								}}
							/>
						))}
				</ToolbarGroup>
			</BlockControls>
		</>
	);
};

export const inspectorControls = (props) => {
	const { attributes, setAttributes } = props;

	const { backgroundColor, textColor, textSize } = attributes;
	return (
		<>
			{/* Colors in the Styles tab's Color group, like the other blocks. They write
			    the same backgroundColor and textColor attributes as before. */}
			<InspectorControls group="color">
				<ColorSettings
					attrKey="backgroundColor"
					label={__("Background Color")}
				/>
				<ColorSettings attrKey="textColor" label={__("Font Color")} />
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
				<PanelBody title={__("Font size", "ultimate-blocks")} initialOpen={false}>
					<RangeControl
						label={__("Font Size")}
						value={textSize}
						onChange={(value) => setAttributes({ textSize: value })}
						min={14}
						max={200}
						beforeIcon="editor-textcolor"
						allowReset
					/>
				</PanelBody>
			</InspectorControls>
		</>
	);
};

export const editorDisplay = (props) => {
	const { isSelected, setState, attributes, setAttributes } = props;

	const {
		textSize,
		imgID,
		imgURL,
		imgAlt,
		ub_testimonial_author,
		ub_testimonial_author_role,
		ub_testimonial_text,
		textAlign,
		authorAlign,
		authorRoleAlign,
		backgroundColor,
		textColor,
		padding,
		margin,
	} = attributes;
	const styles = {
		backgroundColor: backgroundColor,
		color: textColor || "inherit",
		...getSpacingStyles(padding, margin),
	};
	return (
		<div className="ub_testimonial" style={generateStyles(styles)}>
			<div className="ub_testimonial_img">
				{!imgID ? (
					<div className="ub_testimonial_upload_button">
						<MediaUpload
							onSelect={(img) =>
								setAttributes({
									imgID: img.id,
									imgURL: img.url,
									imgAlt: img.alt,
								})
							}
							allowedTypes={["image"]}
							value={imgID}
							render={({ open }) => (
								<Button
									className="components-button button button-medium"
									onClick={open}
								>
									{__("Upload Image")}
								</Button>
							)}
						/>
						<p>{__("Ideal Image size is Square i.e 150x150.")}</p>
					</div>
				) : (
					<div>
						<img src={imgURL} alt={imgAlt} height={100} width={100} />
						{isSelected ? (
							<Button
								className="ub-remove-image"
								onClick={() =>
									setAttributes({
										imgID: null,
										imgURL: null,
										imgAlt: null,
									})
								}
							>
								{icons.remove}
							</Button>
						) : null}
					</div>
				)}
			</div>
			<div className="ub_testimonial_content">
				<RichText
					placeholder={__(
						"This is the testimonial body. Add the testimonial text you want to add here.",
					)}
					className="ub_testimonial_text"
					style={{ fontSize: textSize, textAlign: textAlign }}
					onChange={(value) => setAttributes({ ub_testimonial_text: value })}
					value={ub_testimonial_text}
					keepPlaceholderOnFocus={true}
					allowedFormats={["core/bold", "core/strikethrough", "core/link"]}
					unstableOnFocus={() =>
						setState({
							editable: "testimonial_text",
							activeAlignment: textAlign,
						})
					}
				/>
			</div>
			<div className="ub_testimonial_sign">
				<RichText
					placeholder={__("John Doe")}
					style={{ textAlign: authorAlign }}
					className="ub_testimonial_author"
					onChange={(value) => setAttributes({ ub_testimonial_author: value })}
					value={ub_testimonial_author}
					keepPlaceholderOnFocus={true}
					unstableOnFocus={() =>
						setState({ editable: "author", activeAlignment: authorAlign })
					}
				/>
				<RichText
					placeholder={__("Founder, Company X")}
					style={{ textAlign: authorRoleAlign }}
					className="ub_testimonial_author_role"
					onChange={(value) =>
						setAttributes({ ub_testimonial_author_role: value })
					}
					value={ub_testimonial_author_role}
					keepPlaceholderOnFocus={true}
					allowedFormats={["core/bold", "core/strikethrough", "core/link"]}
					unstableOnFocus={() =>
						setState({
							editable: "author_role",
							activeAlignment: authorRoleAlign,
						})
					}
				/>
			</div>
		</div>
	);
};
