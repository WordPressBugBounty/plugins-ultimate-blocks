import icon from "./icon";
import { isEmpty } from "lodash";
import save from "./save";
import { ReviewBody, getRatingMax, getRatingStep, rescaleParts } from "./components";
import {
	version_1_1_2,
	version_1_1_4,
	version_1_1_5,
	updateFrom,
} from "./oldVersions";
import { removeFromArray, useUniqueBlockID } from "../../common";
import { useEffect, useState } from "react";
import registerPluginBlock from "$Inc/registerPluginBlock";
import {
	CustomFontSizePicker,
	CustomToggleGroupControl,
	SpacingControl,
} from "../components";
import { __ } from "@wordpress/i18n";
import {
	BlockControls,
	InspectorControls,
	PanelColorSettings,
	URLInput,
	useBlockProps,
} from "@wordpress/block-editor";

import {
	ToolbarGroup,
	ToolbarButton,
	Button,
	FormToggle,
	PanelBody,
	PanelRow,
	RangeControl,
	RadioControl,
	SelectControl,
	TextControl,
	DatePicker,
	ToggleControl,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
	Notice,
} from "@wordpress/components";

import { useSelect } from "@wordpress/data";
import metadata from "./block.json";
import GenericStyleControl, {
	createStyleClipboard,
} from "$Inc/components/GenericStyleControl";

const defaultAttributes = {
	ID: {
		type: "string",
		default: "",
	},
	blockID: {
		type: "string",
		default: "",
	},
	authorName: {
		type: "string",
		default: "",
	},
	itemName: {
		type: "string",
		default: "",
	},
	itemType: {
		type: "string",
		default: "Product",
	},
	//for book, movie, and local business link
	itemPage: {
		type: "string",
		default: "",
	},
	itemSubtype: {
		type: "string",
		default: "",
	},
	itemSubsubtype: {
		type: "string",
		default: "",
	},
	valueType: {
		type: "string",
		default: "star", //also support percent
	},
	items: {
		type: "string",
		default: '[{"label":"","value":0}]',
	},
	description: {
		type: "string",
		default: "",
	},
	descriptionAlign: {
		type: "string",
		default: "left",
	},
	imgPosition: {
		type: "string",
		default: "right",
	},
	imgURL: {
		type: "string",
		default: "",
	},
	imgID: {
		type: "number",
	},
	imgAlt: {
		type: "string",
		default: "",
	},
	parts: {
		type: "array",
		default: [{ label: "", value: 0 }],
	},
	starCount: {
		type: "number",
		default: 5,
	},
	useSummary: {
		type: "boolean",
		default: true,
	},
	summaryTitle: {
		type: "string",
		default: "Summary",
	},
	summaryDescription: {
		type: "string",
		default: "",
	},
	callToActionText: {
		type: "string",
		default: "",
	},
	callToActionFontSize: {
		type: "number",
		default: 0,
	},
	callToActionURL: {
		type: "string",
		default: "",
	},
	callToActionBackColor: {
		type: "string",
		default: "#e11b4c",
	},
	callToActionBorderColor: {
		type: "string",
		default: "#ffffff",
	},
	callToActionForeColor: {
		type: "string",
		default: "#ffffff",
	},
	inactiveStarColor: {
		type: "string",
		default: "#888888",
	},
	activeStarColor: {
		type: "string",
		default: "",
	},
	activePercentBarColor: {
		type: "string",
		default: "",
	},
	percentBarColor: {
		type: "string",
		default: "",
	},
	titleAlign: {
		type: "string",
		default: "left",
	},
	authorAlign: {
		type: "string",
		default: "left",
	},
	enableCTA: {
		type: "boolean",
		default: true,
	},
	ctaNoFollow: {
		type: "boolean",
		default: true,
	},
	ctaOpenInNewTab: {
		type: "boolean",
		default: true,
	},
	ctaIsSponsored: {
		type: "boolean",
		default: false,
	},
	ctaAlignment: {
		type: "string",
		default: "left",
	},
	enableReviewSchema: {
		type: "boolean",
		default: true,
	},
	enableImage: {
		type: "boolean",
		default: false,
	},
	enableDescription: {
		type: "boolean",
		default: false,
	},
	starOutlineColor: {
		type: "string",
		default: "",
	},
	imageSize: {
		type: "number",
		default: 100, //range: 0-200
	},
	brand: {
		type: "string",
		default: "",
	},
	sku: {
		type: "string",
		default: "",
	},
	identifier: {
		type: "string",
		default: "",
	},
	identifierType: {
		type: "string",
		default: "gtin", // nsn, mpn, gtin8, gtin12, gtin13, gtin14, gtin
	},
	offerType: {
		type: "string",
		default: "Offer", //can also be set to aggregate offer (which prevevnts calltoactionurl from being  used as offer url)
	},
	offerStatus: {
		type: "string",
		default: "InStock", //available values: Discontinued, InStock, InStoreOnly, LimitedAvailability, OnlineOnly, OutOfStock, PreOrder, PreSale, SoldOut
	},
	//begin aggregate offer-only attributes
	offerHighPrice: {
		type: "number",
		default: 0,
	},
	offerLowPrice: {
		type: "number",
		default: 0,
	},
	offerCount: {
		type: "number",
		default: 0,
	},
	//end aggregate offer-only attributes
	offerPrice: {
		//only for offer
		type: "number",
		default: 0,
	},
	offerCurrency: {
		type: "string",
		default: "USD",
	},
	offerExpiry: {
		type: "number",
		//default: 60 * (10080 + Math.ceil(Date.now() / 60000)),
		default: 0,
	},
	usePhysicalAddress: {
		type: "boolean",
		default: true, //can be set to false when using event itemType
	},
	address: {
		//for localbusiness location, organiztion location, and event location
		type: "string",
		default: "",
	},
	addressName: {
		//for event location
		type: "string",
		default: "",
	},
	url: {
		//for event and organization virtual location
		type: "string",
		default: "",
	},
	reviewPublisher: {
		type: "string",
		default: "",
	},
	reviewPublicationDate: {
		type: "number",
		default: Math.ceil(Date.now() / 1000),
	},
	//beginning of book-only attributes
	bookAuthorName: {
		type: "string",
		default: "",
	},
	isbn: {
		type: "string",
		default: "",
	},

	//end of book-only attributes
	cuisines: {
		//for restaurant
		type: "array",
		default: [], //should be an array of strings
	},
	phoneNumber: {
		type: "string",
		default: "",
	},
	priceRange: {
		type: "string",
		default: "",
	},
	appCategory: {
		//softwareapplication only
		type: "string",
		default: "",
	},
	operatingSystem: {
		//softwareapplication only
		type: "string",
		default: "",
	},
	provider: {
		//for course
		type: "string",
		default: "",
	},
	//beginning of event-only attributes
	eventStartDate: {
		type: "number",
		default: 60 * (1440 + Math.ceil(Date.now() / 60000)), // 24 hours from Date.now
	},
	eventEndDate: {
		type: "number",
		default: 0, //toggling an option should set this to 48 hours from Date.now
	},
	eventPage: {
		type: "string",
		default: "",
	},
	organizer: {
		type: "string",
		default: "",
	},
	performer: {
		type: "string",
		default: "",
	},
	//end event only attributes
	//begin video object attributes
	videoUploadDate: {
		type: "number",
		default: Math.ceil(Date.now() / 1000),
	},
	videoURL: {
		type: "string",
		default: "",
	},
};

function ReviewMain(props) {
	const [editable, setEditable] = useState("");
	const [editedStar, setEditedStar] = useState(0);
	const [lastCuisine, setLastCuisine] = useState("");
	const [setEventEndDate, toggleSetEventEndDate] = useState(false);
	const [offerPriceRaw, setOfferPriceRaw] = useState(
		String(props.attributes.offerPrice ?? 0),
	);
	const [offerHighPriceRaw, setOfferHighPriceRaw] = useState(
		String(props.attributes.offerHighPrice ?? 0),
	);
	const [offerLowPriceRaw, setOfferLowPriceRaw] = useState(
		String(props.attributes.offerLowPrice ?? 0),
	);
	const [isLoaded, setIsLoaded] = useState(false);
	const [setCTAFontSize, toggleSetCTAFontSize] = useState(false);

	const styleClipboard = createStyleClipboard("ub_review_copied_style", [
		"imgPosition",
		"valueType",
		"starCount",
		"inactiveStarColor",
		"activeStarColor",
		"starOutlineColor",
		"activePercentBarColor",
		"percentBarColor",
		"titleAlign",
		"authorAlign",
		"descriptionAlign",
		"ctaAlignment",
		"callToActionBackColor",
		"callToActionBorderColor",
		"callToActionForeColor",
		"callToActionFontSize",
		"mainTitleFontSize",
		"summaryTitleFontSize",
		"imageSize",
		"borderStyle",
		"borderWidth",
		"borderColor",
		"borderRadius",
		"padding",
		"margin",
	]);

	const {
		attributes: {
			blockID,
			authorName,
			itemName,
			itemPage,
			itemType,
			itemSubtype,
			itemSubsubtype,
			description,
			imgPosition,
			imgID,
			imgAlt,
			imgURL,
			valueType,
			items,
			parts,
			starCount,
			pointScale,
			reviewLayout,
			showPriceBadge,
			useSummary,
			summaryTitle,
			summaryDescription,
			callToActionText,
			callToActionFontSize,
			callToActionURL,
			callToActionBackColor,
			callToActionBorderColor,
			callToActionForeColor,
			inactiveStarColor,
			activeStarColor,
			starOutlineColor,
			activePercentBarColor,
			percentBarColor,
			titleAlign,
			authorAlign,
			descriptionAlign,
			enableCTA,
			ctaNoFollow,
			ctaOpenInNewTab,
			ctaIsSponsored,
			ctaAlignment,
			enableReviewSchema,
			enableProductReview,
			enableAggregateRating,
			enableImage,
			enableDescription,
			imageSize,
			brand,
			sku,
			identifier,
			identifierType,
			offerType,
			offerPrice,
			offerCurrency,
			offerStatus,
			offerCount,
			offerExpiry,
			enableShippingDetails,
			shippingCountry,
			shippingRate,
			shippingHandlingDays,
			shippingTransitDays,
			enableReturnPolicy,
			returnPolicyCategory,
			merchantReturnDays,
			returnMethod,
			returnFees,
			returnApplicableCountry,
			cuisines,
			appCategory,
			operatingSystem,
			provider,
			isbn,
			bookAuthorName,
			reviewPublisher,
			reviewPublicationDate,
			address,
			addressName,
			priceRange,
			phoneNumber,
			eventStartDate,
			eventEndDate,
			usePhysicalAddress,
			eventPage,
			organizer,
			performer,
			videoUploadDate,
			videoURL,
			padding,
			margin,
			summaryTitleFontSize,
			mainTitleFontSize,
		},
		setAttributes,
		isSelected,
		block,
		rootBlockClientId,
		proColorControls,
		proWrapperStyles,
		prosCons,
		reviewExtras,
		reviewWrapperRef,
		prosConsColorProvides,
		ProInspectorContextProvider,
	} = props;
	const blockProps = useBlockProps();
	const setAlignment = (target, value) => {
		switch (target) {
			case "reviewTitle":
				setAttributes({ titleAlign: value });
				break;
			case "reviewAuthor":
				setAttributes({ authorAlign: value });
				break;
			case "reviewItemDescription":
				setAttributes({ descriptionAlign: value });
				break;
		}
	};

	const getCurrentAlignment = (target) => {
		switch (target) {
			case "reviewTitle":
				return titleAlign;
			case "reviewAuthor":
				return authorAlign;
			case "reviewItemDescription":
				return descriptionAlign;
		}
	};
	useUniqueBlockID(blockID, block?.clientId, rootBlockClientId, setAttributes);

	useEffect(() => {
		const initialAttributes = {};

		if (blockID === "") {
			Object.assign(initialAttributes, {
				blockID: block.clientId,
				starOutlineColor: "#f7b708",
				activeStarColor: "#f7b708",
				reviewPublicationDate: Math.floor(Date.now() / 1000),
			});
		} else {
			if (starOutlineColor === "") {
				Object.assign(initialAttributes, {
					starOutlineColor: "#000000",
				});
			}
			if (activeStarColor === "") {
				Object.assign(initialAttributes, {
					activeStarColor: "#eeee00",
				});
			}
		}

		setAttributes(initialAttributes);

		if (
			items &&
			items !== JSON.stringify(parts) &&
			parts.length === 1 &&
			parts[0].label === "" &&
			parts[0].value === 0
		) {
			setAttributes({
				parts: JSON.parse(items),
				items: '[{"label":"","value":0}]',
			});
		}

		if (!isLoaded) {
			setIsLoaded(true);
			toggleSetCTAFontSize(callToActionFontSize > 0);
		}
	}, []);

	//begin dropdown setup
	let itemTypeExtras;

	const subtypeCategories = {
		Book: ["Audiobook"],
		Event: [
			"BusinessEvent",
			"ChildrensEvent",
			"ComedyEvent",
			"CourseInstance",
			"DanceEvent",
			"DeliveryEvent",
			"EducationEvent",
			"EventSeries", //pending
			"Festival",
			"FoodEvent",
			"Hackathon", //pending
			"LiteraryEvent",
			"MusicEvent",
			"PublicationEvent",
			"SaleEvent",
			"ScreeningEvent",
			"SocialEvent",
			"SportsEvent",
			"TheaterEvent",
			"VisualArtsEvent",
		],
		Game: ["VideoGame"],
		LocalBusiness: [
			"AnimalShelter",
			"ArchiveOrganization", //pending
			"AutomotiveBusiness",
			"ChildCare",
			"Dentist",
			"DryCleaningOrLaundry",
			"EmergencyService",
			"EmploymentAgency",
			"EntertainmentBusiness",
			"FinancialService",
			"FoodEstablishment",
			"GovernmentOffice",
			"HealthAndBeautyBusiness",
			"HomeAndConstructionBusiness",
			"InternetCafe",
			"LegalService",
			"Library",
			"LodgingBusiness",
			"MedicalBusiness",
			"ProfessionalService",
			"RadioStation",
			"RealEstateAgent",
			"RecyclingCenter",
			"SelfStorage",
			"ShoppingCenter",
			"SportsActivityLocation",
			"TelevisionStation",
			"TouristInformationCenter",
			"TravelAgency",
		],
		MediaObject: [
			"3DModel", //pending
			"AudioObject",
			"DataDownload",
			"ImageObject",
			"LegislationObject", //pending
			"MusicVideoObject",
			"VideoObject",
		],
		MusicPlaylist: ["MusicAlbum", "MusicRelease"],
		Organization: [
			"Airline",
			"Consortium", //pending
			"Corporation",
			"EducationalOrganization",
			"FundingScheme", //pending
			"GovernmentOrganization",
			"LibrarySystem", //pending
			"MedicalOrganization",
			"NewsMediaOrganization", //pending
			"NGO",
			"PerformingGroup",
			"Project", //pending
			"SportsOrganization",
			"WorkersUnion",
		],
		Product: [
			"IndividualProduct",
			"ProductCollection",
			"ProductGroup",
			"ProductModel",
			"SomeProducts",
			"Vehicle",
		],
		SoftwareApplication: ["MobileApplication", "VideoGame", "WebApplication"],
	};

	const subsubtypes = {
		PublicationEvent: ["BroadcastEvent", "OnDemandEvent"],
		EducationalOrganization: [
			"CollegeOrUniversity",
			"ElementarySchool",
			"HighSchool",
			"MiddleSchool",
			"Preschool",
			"School",
		],
		MedicalOrganization: [
			"Dentist",
			"DiagnosticLab",
			"Hospital",
			"MedicalClinic",
			"Pharmacy",
			"Physician",
			"VeterinaryCare",
		],
		PerformingGroup: ["DanceGroup", "MusicGroup", "TheaterGroup"],
		Project: ["FundingAgency", "ResearchProject"],
		SportsOrganization: ["SportsTeam"],
		AutomotiveBusiness: [
			"AutoBodyShop",
			"AutoDealer",
			"AutoPartsStore",
			"AutoRental",
			"AutoRepair",
			"AutoWash",
			"GasStation",
			"MotorcycleDealer",
			"MotorcycleRepair",
		],
		EmergencyService: ["FireStation", "Hospital", "PoliceStation"],
		EntertainmentBusiness: [
			"AdultEntertainment",
			"AmusementPark",
			"ArtGallery",
			"Casino",
			"ComedyClub",
			"MovieTheater",
			"NightClub",
		],
		FinancialService: [
			"AccountingService",
			"AutomatedTeller",
			"BankOrCreditUnion",
			"InsuranceAgency",
		],
		FoodEstablishment: [
			"Bakery",
			"BarOrPub",
			"Brewery",
			"CafeOrCoffeeShop",
			"Distillery",
			"FastFoodRestaurant",
			"IceCreamShop",
			"Restaurant",
			"Winery",
		],
		GovernmentOffice: ["PostOffice"],
		HealthAndBeautyBusiness: [
			"BeautySalon",
			"DaySpa",
			"HairSalon",
			"HealthClub",
			"NailSalon",
			"TattooParlor",
		],
		HomeAndConstructionBusiness: [
			"Electrician",
			"GeneralContractor",
			"HVACBusiness",
			"HousePainter",
			"Locksmith",
			"MovingCompany",
			"Plumber",
			"RoofingContractor",
		],
		LegalService: ["Attorney", "Notary"],
		LodgingBusiness: [
			"BedAndBreakfast",
			"Campground",
			"Hostel",
			"Hotel",
			"Motel",
			"Resort",
		],
		MedicalBusiness: [
			//only subtypes that support reviews are included
			"Dentist",
			"MedicalClinic",
			"Optician",
			"Pharmacy",
			"Physician",
		],
		SportsActivityLocation: [
			"BowlingAlley",
			"ExerciseGym",
			"GolfCourse",
			"HealthClub",
			"PublicSwimmingPool",
			"SkiResort",
			"SportsClub",
			"StadiumOrArena",
			"TennisComplex",
		],
		Store: [
			"AutoPartsStore",
			"BikeStore",
			"BookStore",
			"ClothingStore",
			"ComputerStore",
			"ConvenienceStore",
			"DepartmentStore",
			"ElectronicsStore",
			"Florist",
			"FurnitureStore",
			"GardenStore",
			"GroceryStore",
			"HardwareStore",
			"HobbyShop",
			"HomeGoodsStore",
			"JewelryStore",
			"LiquorStore",
			"MensClothingStore",
			"MobilePhoneStore",
			"MovieRentalStore",
			"MusicStore",
			"OfficeEquipmentStore",
			"OutletStore",
			"PawnShop",
			"PetStore",
			"ShoeStore",
			"SportingGoodsStore",
			"TireShop",
			"ToyStore",
			"WholesaleStore",
		],
	};

	const addressInput = (
		<TextControl
			label={__("Address")}
			value={address}
			onChange={(address) => setAttributes({ address })}
		/>
	);
	const cuisineInput = (
		<>
			<p>{__("Serves cuisine")}</p>
			<ul className="ub_review_cuisine_list">
				{Array.isArray(cuisines) && cuisines.length > 0 ? (
					cuisines.map((c, i) => (
						<li key={i}>
							{c}
							<span
								className="dashicons dashicons-dismiss"
								onClick={() => {
									setAttributes({
										cuisines: [
											...cuisines.slice(0, i),
											...cuisines.slice(i + 1),
										],
									});
								}}
							/>
						</li>
					))
				) : (
					<span>{__("Cuisine list empty")}</span>
				)}
			</ul>
			<label>{__("Add a cuisine to the list")}</label>
			<input
				type="text"
				value={lastCuisine}
				onKeyUp={(e) => {
					if (e.key === "Enter" && e.target.value !== "") {
						setAttributes({
							cuisines: [...cuisines, e.target.value],
						});
						setLastCuisine("");
					}
				}}
				onChange={(e) => {
					if (e.target.value.includes(",")) {
						const latestItemArray = e.target.value.split(",");

						if (latestItemArray[0] !== "") {
							setAttributes({
								cuisines: [
									...(cuisines.length > 1 || cuisines[0] !== ""
										? cuisines
										: []),
									...latestItemArray.slice(0, latestItemArray.length - 1),
								],
							});
							setLastCuisine(latestItemArray[latestItemArray.length - 1]);
						}
					} else {
						setLastCuisine(e.target.value);
					}
				}}
				onBlur={() => {
					if (lastCuisine !== "") {
						setAttributes({
							cuisines: [
								...(cuisines.length > 1 || cuisines[0] !== "" ? cuisines : []),
								lastCuisine,
							],
						});
						setLastCuisine("");
					}
				}}
			/>
		</>
	);

	const itemURLInput = (
		<div id="ub_review_item_page_input">
			<URLInput
				label={__(`${itemType} Page`)}
				autoFocus={false}
				value={itemPage}
				onChange={(itemPage) => setAttributes({ itemPage })}
			/>
		</div>
	);

	const offerAttributes = [
		"offerType",
		"offerStatus",
		"offerHighPrice",
		"offerLowPrice",
		"offerCount",
		"offerPrice",
		"offerCurrency",
		"offerExpiry",
	];
	let unusedDefaults = [
		"bookAuthorName",
		"isbn",
		"provider",
		...offerAttributes,
		"startDate",
		"endDate",
		"usePhysicalAddress",
		"addressName",
		"address",
		"eventPage",
		"itemPage",
		"organizer",
		"performer",
		"brand",
		"sku",
		"identifierType",
		"identifier",
		"cuisines",
		"phoneNumber",
		"priceRange",
		"appCategory",
		"operatingSystem",
		"videoUploadDate",
		"videoURL",
	];

	switch (itemType) {
		default:
			//there's nothing to add
			break;
		case "Book":
			itemTypeExtras = (
				<>
					<TextControl
						label={__("ISBN")}
						value={isbn}
						onChange={(isbn) => setAttributes({ isbn })}
					/>
					<TextControl
						label={__("Book author name")}
						value={bookAuthorName}
						onChange={(bookAuthorName) => setAttributes({ bookAuthorName })}
					/>
					{itemURLInput}
				</>
			);
			unusedDefaults = removeFromArray(unusedDefaults, [
				"isbn",
				"bookAuthorName",
				"itemPage",
			]);
			break;
		case "Course":
			itemTypeExtras = (
				<TextControl
					label={__("Provider")}
					value={provider}
					onChange={(provider) => setAttributes({ provider })}
				/>
			);
			unusedDefaults = removeFromArray(unusedDefaults, "provider");
			break;
		case "Event":
			itemTypeExtras = (
				<>
					<h3>{__("Event start date")}</h3>
					<DatePicker
						currentDate={eventStartDate * 1000}
						onChange={(newDate) => {
							const newDateVal = Math.floor(Date.parse(newDate) / 1000);
							setAttributes({ eventStartDate: newDateVal });
							if (setEventEndDate && eventEndDate <= newDateVal) {
								setAttributes({
									eventEndDate: 86400 + newDateVal,
								});
							}
						}}
					/>
					<label htmlFor="ub-review-event-date-toggle">
						{__("Use event end date")}
					</label>
					<FormToggle
						id="ub-review-event-date-toggle"
						label={__("Set event end date")}
						checked={setEventEndDate}
						onChange={() => {
							toggleSetEventEndDate(!setEventEndDate);
							setAttributes({
								eventEndDate: setEventEndDate ? 0 : 86400 + eventStartDate,
							});
						}}
					/>
					{setEventEndDate && (
						<>
							<h3>{__("Event end date")}</h3>
							<DatePicker
								currentDate={eventEndDate * 1000}
								onChange={(newDate) =>
									setAttributes({
										eventEndDate: Math.floor(Date.parse(newDate) / 1000),
									})
								}
							/>
						</>
					)}
					<PanelBody title={__("Event venue")} initialOpen>
						<Button
							icon="admin-home"
							isPrimary={usePhysicalAddress}
							onClick={() => setAttributes({ usePhysicalAddress: true })}
							showTooltip={true}
							label={"Use physical location"}
						/>
						<Button
							icon="admin-site-alt3"
							isPrimary={!usePhysicalAddress}
							onClick={() => setAttributes({ usePhysicalAddress: false })}
							showTooltip={true}
							label={"Use virtual location"}
						/>
						{usePhysicalAddress ? (
							<>
								<TextControl
									label={__("Address Name")}
									value={addressName}
									onChange={(addressName) => setAttributes({ addressName })}
								/>
								{addressInput}
							</>
						) : (
							<div id="ub_review_event_page_input">
								<URLInput
									label={__("Event Page")}
									autoFocus={false}
									value={eventPage}
									onChange={(eventPage) => setAttributes({ eventPage })}
								/>
							</div>
						)}
					</PanelBody>
					<TextControl
						label={__("Performer")}
						value={performer}
						onChange={(performer) => setAttributes({ performer })}
					/>
					<TextControl
						label={__("Organizer")}
						value={organizer}
						onChange={(organizer) => setAttributes({ organizer })}
					/>
				</>
			);
			unusedDefaults = removeFromArray(unusedDefaults, [
				...offerAttributes,
				"startDate",
				"endDate",
				"usePhysicalAddress",
				"addressName",
				"address",
				"eventPage",
				"organizer",
				"performer",
			]);
			break;
		case "Product":
			itemTypeExtras = (
				<>
					<TextControl
						label={__("Brand")}
						value={brand}
						onChange={(brand) => setAttributes({ brand })}
					/>
					<TextControl
						label={__("SKU")}
						value={sku}
						onChange={(sku) => setAttributes({ sku })}
					/>
					<TextControl
						label={__("Identifier")}
						value={identifier}
						onChange={(identifier) => setAttributes({ identifier })}
					/>
					<SelectControl
						label={__("Identifier type")}
						value={identifierType}
						options={[
							"nsn",
							"mpn",
							"gtin8",
							"gtin12",
							"gtin13",
							"gtin14",
							"gtin",
						].map((a) => ({
							label: __(a.toUpperCase()),
							value: a,
						}))}
						onChange={(identifierType) => setAttributes({ identifierType })}
					/>
					<PanelBody title={__("Shipping details", "ultimate-blocks")} initialOpen={false}>
						<ToggleControl
							label={__("Enable shipping details")}
							checked={enableShippingDetails}
							onChange={() =>
								setAttributes({
									enableShippingDetails: !enableShippingDetails,
								})
							}
						/>
						{enableShippingDetails && (
							<>
								<TextControl
									label={__("Shipping Country (ISO code)")}
									value={shippingCountry}
									onChange={(shippingCountry) =>
										setAttributes({ shippingCountry })
									}
								/>
								<TextControl
									label={__(`Shipping Rate (${offerCurrency})`)}
									value={shippingRate}
									onChange={(val) => {
										if (!isNaN(Number(val))) {
											setAttributes({ shippingRate: Number(val) });
										}
									}}
								/>
								<TextControl
									label={__("Handling Time (days)")}
									value={shippingHandlingDays}
									onChange={(val) => {
										if (!isNaN(Number(val))) {
											setAttributes({ shippingHandlingDays: Number(val) });
										}
									}}
								/>
								<TextControl
									label={__("Transit Time (days)")}
									value={shippingTransitDays}
									onChange={(val) => {
										if (!isNaN(Number(val))) {
											setAttributes({ shippingTransitDays: Number(val) });
										}
									}}
								/>
							</>
						)}
					</PanelBody>
					<PanelBody title={__("Return policy", "ultimate-blocks")} initialOpen={false}>
						<ToggleControl
							label={__("Enable return policy")}
							checked={enableReturnPolicy}
							onChange={() =>
								setAttributes({
									enableReturnPolicy: !enableReturnPolicy,
								})
							}
						/>
						{enableReturnPolicy && (
							<>
								<SelectControl
									label={__("Return Window")}
									value={returnPolicyCategory}
									options={[
										{
											label: __("Finite return window"),
											value: "MerchantReturnFiniteReturnWindow",
										},
										{
											label: __("No returns"),
											value: "MerchantReturnNotPermitted",
										},
										{
											label: __("Unlimited returns"),
											value: "MerchantReturnUnlimitedWindow",
										},
										{
											label: __("Unspecified"),
											value: "MerchantReturnUnspecified",
										},
									]}
									onChange={(returnPolicyCategory) =>
										setAttributes({ returnPolicyCategory })
									}
								/>
								{returnPolicyCategory === "MerchantReturnFiniteReturnWindow" && (
									<TextControl
										label={__("Return Window (days)")}
										value={merchantReturnDays}
										onChange={(val) => {
											if (!isNaN(Number(val))) {
												setAttributes({ merchantReturnDays: Number(val) });
											}
										}}
									/>
								)}
								<SelectControl
									label={__("Return Method")}
									value={returnMethod}
									options={[
										{ label: __("By mail"), value: "ReturnByMail" },
										{ label: __("In store"), value: "ReturnInStore" },
										{ label: __("At kiosk"), value: "ReturnAtKiosk" },
									]}
									onChange={(returnMethod) =>
										setAttributes({ returnMethod })
									}
								/>
								<SelectControl
									label={__("Return Fees")}
									value={returnFees}
									options={[
										{ label: __("Free returns"), value: "FreeReturn" },
										{
											label: __("Restocking fee"),
											value: "RestockingFees",
										},
										{
											label: __("Customer pays return shipping"),
											value: "ReturnShippingFees",
										},
									]}
									onChange={(returnFees) => setAttributes({ returnFees })}
								/>
								<TextControl
									label={__("Applicable Country (ISO code)")}
									value={returnApplicableCountry}
									onChange={(returnApplicableCountry) =>
										setAttributes({ returnApplicableCountry })
									}
								/>
							</>
						)}
					</PanelBody>
				</>
			);
			unusedDefaults = removeFromArray(unusedDefaults, [
				"brand",
				"sku",
				"identifiertype",
				"identifier",
				...offerAttributes,
				"enableShippingDetails",
				"shippingCountry",
				"shippingRate",
				"shippingHandlingDays",
				"shippingTransitDays",
				"enableReturnPolicy",
				"returnPolicyCategory",
				"merchantReturnDays",
				"returnMethod",
				"returnFees",
				"returnApplicableCountry",
			]);

			break;
		case "LocalBusiness":
			itemTypeExtras = (
				<>
					{itemSubtype === "FoodEstablishment" &&
						itemSubsubtype !== "Distillery" &&
						cuisineInput}
					{!(
						["AnimalShelter", "ArchiveOrganization"].includes(itemSubtype) ||
						["FireStation", "PoliceStation"].includes(itemSubsubtype)
					) && (
						<TextControl
							label={__("Price Range")}
							value={priceRange}
							onChange={(priceRange) => setAttributes({ priceRange })}
						/>
					)}
					{addressInput}
					<TextControl
						label={__("Telephone Number")}
						type="tel"
						value={phoneNumber}
						onChange={(phoneNumber) => setAttributes({ phoneNumber })}
					/>
					{itemURLInput}
				</>
			);
			if (
				itemSubtype === "FoodEstablishment" &&
				itemSubsubtype !== "Distillery"
			) {
				unusedDefaults = removeFromArray(unusedDefaults, "cuisines");
			}
			unusedDefaults = removeFromArray(unusedDefaults, [
				"address",
				"itemPage",
				"phoneNumber",
				"priceRange",
			]);
			break;
		case "Movie":
			itemTypeExtras = itemURLInput;
			unusedDefaults = removeFromArray(unusedDefaults, ["itemPage"]);
			break;
		case "Organization":
			itemTypeExtras = (
				<>
					{(itemSubsubtype === "Hospital" ||
						subsubtypes.MedicalBusiness.includes(itemSubsubtype)) && (
						<TextControl
							label={__("Price Range")}
							value={priceRange}
							onChange={(priceRange) => setAttributes({ priceRange })}
						/>
					)}
					{addressInput}
					<TextControl
						label={__("Telephone Number")}
						type="tel"
						value={phoneNumber}
						onChange={(phoneNumber) => setAttributes({ phoneNumber })}
					/>
				</>
			);
			unusedDefaults = removeFromArray(unusedDefaults, [
				"address",
				"phoneNumber",
				"priceRange",
			]);
			break;
		case "SoftwareApplication":
			itemTypeExtras = (
				<>
					<TextControl
						label={__("Application Category")}
						value={appCategory}
						onChange={(appCategory) => setAttributes({ appCategory })}
					/>
					<TextControl
						label={__("Operating System")}
						value={operatingSystem}
						onChange={(operatingSystem) => setAttributes({ operatingSystem })}
					/>
				</>
			);
			unusedDefaults = removeFromArray(unusedDefaults, [
				...offerAttributes,
				"appCategory",
				"operatingSystem",
			]);
			break;
		case "MediaObject":
			if (itemSubtype === "VideoObject") {
				itemTypeExtras = (
					<>
						<h3>{__("Video upload date")}</h3>,
						<DatePicker
							currentDate={videoUploadDate * 1000}
							onChange={(newDate) =>
								setAttributes({
									videoUploadDate: Math.floor(Date.parse(newDate) / 1000),
								})
							}
						/>
						<div id="ub_review_video_url_input">
							<URLInput
								label={__("Video URL")}
								autoFocus={false}
								value={videoURL}
								onChange={(videoURL) => setAttributes({ videoURL })}
							/>
						</div>
					</>
				);
				unusedDefaults = removeFromArray(unusedDefaults, [
					"videoUploadDate",
					"videoURL",
				]);
			}
			break;
	}

	const schemaDefaults = Object.keys(
		Object.assign({}, defaultAttributes),
	).reduce((defaults, attr) => {
		if (unusedDefaults.includes(attr)) {
			defaults[attr] = defaultAttributes[attr].default;
		}
		return defaults;
	}, {});

	const unusedAttributes = Object.keys(props.attributes).reduce(
		(defaults, attr) => {
			if (
				unusedDefaults.includes(attr) &&
				props.attributes[attr] !== schemaDefaults[attr] &&
				!isEmpty(props.attributes[attr])
			) {
				defaults[attr] = defaultAttributes[attr].default;
			}
			return defaults;
		},
		{},
	);

	if (Object.keys(unusedAttributes).length) {
		setAttributes(unusedAttributes);
	}

	const parser = new DOMParser();
	const WrapperContextTag = ProInspectorContextProvider ?? "div";

	// fields Google requires for review/rating rich results to be eligible
	const missingRequiredFields = [];
	if (!itemName) {
		missingRequiredFields.push(__("Item Name"));
	}
	if (!authorName) {
		missingRequiredFields.push(__("Author Name"));
	}
	if (parts.every((item) => item.value === 0)) {
		missingRequiredFields.push(__("a rating value"));
	}
	if (
		(itemType === "Product" || itemType === "SoftwareApplication") &&
		offerType === "Offer" &&
		Number(offerPriceRaw) === 0
	) {
		missingRequiredFields.push(__("Offer Price"));
	}
	if (itemType === "Course" && !description) {
		missingRequiredFields.push(__("Description"));
	}
	if (itemType === "Event") {
		if (usePhysicalAddress) {
			if (!addressName || !address) {
				missingRequiredFields.push(__("Event Venue Address"));
			}
		} else if (!eventPage) {
			missingRequiredFields.push(__("Event Page"));
		}
	}
	if ((itemType === "Movie" || itemSubtype === "VideoObject") && !imgURL) {
		missingRequiredFields.push(__("Image"));
	}
	if (itemType === "LocalBusiness" && !address) {
		missingRequiredFields.push(__("Address"));
	}

	// fields Google lists as Recommended (not required) for richer results
	const recommendedFields = [];
	if (itemType === "Product") {
		if (!brand) {
			recommendedFields.push(__("Brand"));
		}
		if (!identifier) {
			recommendedFields.push(__("Identifier"));
		}
	}
	if (itemType === "SoftwareApplication") {
		if (!appCategory) {
			recommendedFields.push(__("Application Category"));
		}
		if (!operatingSystem) {
			recommendedFields.push(__("Operating System"));
		}
	}
	if (itemType === "Course" && !provider) {
		recommendedFields.push(__("Provider"));
	}

	return (
		<div {...blockProps}>
			<WrapperContextTag
				attributes={props.attributes}
				setAttributes={setAttributes}
			>
				{isSelected && (
					<>
						<InspectorControls group="settings">
							<PanelBody title={__("Layout", "ultimate-blocks")} initialOpen={true}>
								<ToggleGroupControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									isBlock
									label={__("Layout", "ultimate-blocks")}
									hideLabelFromVision
									value={reviewLayout}
									onChange={(newLayout) =>
										setAttributes({ reviewLayout: newLayout })
									}
								>
									<ToggleGroupControlOption
										value="classic"
										label={__("Classic", "ultimate-blocks")}
									/>
									<ToggleGroupControlOption
										value="card"
										label={__("Product Card", "ultimate-blocks")}
									/>
								</ToggleGroupControl>
								{reviewLayout === "card" && (
									<ToggleControl
										__nextHasNoMarginBottom
										label={__("Show price", "ultimate-blocks")}
										help={
											offerPrice > 0
												? __(
														"Shows the offer price from Review Schema beside the title.",
														"ultimate-blocks",
													)
												: __(
														"Set an offer price under Review Schema to show it beside the title.",
														"ultimate-blocks",
													)
										}
										checked={showPriceBadge}
										onChange={() =>
											setAttributes({ showPriceBadge: !showPriceBadge })
										}
									/>
								)}
							</PanelBody>
							<PanelBody title={__("Rating format", "ultimate-blocks")} initialOpen={false}>
								<RadioControl
									selected={valueType}
									options={[
										{ label: __("Stars", "ultimate-blocks"), value: "star" },
										{ label: __("Percentage", "ultimate-blocks"), value: "percent" },
										{ label: __("Points", "ultimate-blocks"), value: "point" },
									]}
									onChange={(newValueType) => {
										setAttributes({
											valueType: newValueType,
											parts: rescaleParts(
												parts,
												getRatingMax(valueType, starCount, pointScale),
												getRatingMax(newValueType, starCount, pointScale),
												//finer than the input step, so little is lost
												newValueType === "percent" ? 1 : 0.1,
											),
											activePercentBarColor:
												newValueType === "percent" && !activePercentBarColor
													? "#e11b4c"
													: activePercentBarColor,
										});
									}}
								/>
								{valueType === "point" && (
									<ToggleGroupControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										isBlock
										label={__("Scale", "ultimate-blocks")}
										value={pointScale}
										onChange={(newScale) =>
											setAttributes({
												pointScale: newScale,
												parts: rescaleParts(
													parts,
													pointScale,
													newScale,
													0.1,
												),
											})
										}
									>
										<ToggleGroupControlOption
											value={5}
											label={__("Out of 5", "ultimate-blocks")}
										/>
										<ToggleGroupControlOption
											value={10}
											label={__("Out of 10", "ultimate-blocks")}
										/>
									</ToggleGroupControl>
								)}
								{editedStar > -1 && (
									<RangeControl
										label={__(
											`Value for ${
												parser.parseFromString(
													parts[editedStar].label,
													"text/html",
												).body.textContent || "current feature"
											}`,
										)}
										value={parts[editedStar].value}
										onChange={(newValue) => {
											setAttributes({
												parts: [
													...parts.slice(0, editedStar),
													Object.assign({}, parts[editedStar], {
														value: newValue,
													}),
													...parts.slice(editedStar + 1),
												],
											});
										}}
										min={valueType === "percent" ? 1 : 0}
										max={getRatingMax(valueType, starCount, pointScale)}
										step={getRatingStep(valueType)}
									/>
								)}
								<p>
									{__(
										"This lets you set the value for whichever feature list item you are currently editing.",
									)}
								</p>
							</PanelBody>
							<PanelBody title={__("Content", "ultimate-blocks")} initialOpen={false}>
								<PanelRow>
									<label htmlFor="ub-review-summary-toggle">
										{__("Use review summary")}
									</label>
									<FormToggle
										id="ub-review-summary-toggle"
										label={__("Use review summary")}
										checked={useSummary}
										onChange={() =>
											setAttributes({
												useSummary: !useSummary,
											})
										}
									/>
								</PanelRow>
								{!(
									enableReviewSchema &&
									(itemType === "Movie" || itemSubtype === "VideoObject")
								) && (
									//images are required for these item types and optional for the rest
									<PanelRow>
										<label htmlFor="ub-review-image-toggle">
											{__("Enable review image")}
										</label>
										<FormToggle
											id="ub-review-image-toggle"
											label={__("Enable review image")}
											checked={enableImage}
											onChange={() =>
												setAttributes({
													enableImage: !enableImage,
												})
											}
										/>
									</PanelRow>
								)}
								{enableImage && (
									<>
										{/* TextControl keeps the field inside the sidebar; the bare
										    number input was wider than the panel and added a scroll bar. */}
										<TextControl
											type="number"
											label={__("Image size")}
											value={imageSize}
											onChange={(value) =>
												setAttributes({
													imageSize: Number(value),
												})
											}
										/>
										<SelectControl
											label={__("Image position")}
											value={imgPosition}
											onChange={(imgPosition) =>
												setAttributes({
													imgPosition,
												})
											}
											options={[
												"left",
												"right",
												...(enableDescription ? ["top", "bottom"] : []),
											].map((a) => ({
												label: __(a),
												value: a,
											}))}
										/>
									</>
								)}
								{(!enableReviewSchema || itemType !== "Course") && (
									<PanelRow>
										<label htmlFor="ub-review-description-toggle">
											{__("Enable review description")}
										</label>
										<FormToggle
											id="ub-review-description-toggle"
											label={__("Enable review description")}
											checked={enableDescription}
											onChange={() => {
												setAttributes({
													enableDescription: !enableDescription,
												});
												if (
													!enableDescription &&
													["top", "bottom"].includes(imgPosition)
												) {
													setAttributes({
														imgPosition: "right",
													});
												}
											}}
										/>
									</PanelRow>
								)}
							</PanelBody>

							<PanelBody title={__("Call to action", "ultimate-blocks")} initialOpen={false}>
								<PanelRow>
									<label htmlFor="ub-review-cta-enable">{__("Enable")}</label>
									<FormToggle
										id="ub-review-cta-enable"
										label={__("Enable")}
										checked={enableCTA}
										onChange={() =>
											setAttributes({
												enableCTA: !enableCTA,
											})
										}
									/>
								</PanelRow>
								{enableCTA && (
									<>
										{/* CustomToggleGroupControl replaces ButtonGroup, deprecated since WP 6.8 (console: "wp.components.ButtonGroup is deprecated") */}
										<CustomToggleGroupControl
											isBlock
											label={__("Alignment")}
											attributeKey="ctaAlignment"
											options={["left", "center", "right"].map((a) => ({
												value: a,
												icon: `align-${a}`,
												label: a,
											}))}
										/>
									</>
								)}
							</PanelBody>
						</InspectorControls>
						<InspectorControls group="styles">
							<PanelBody title={__("Color", "ultimate-blocks")}>
								{proColorControls && proColorControls}
								{valueType === "star" ? (
									<PanelColorSettings
										title={__("Star colors", "ultimate-blocks")}
										initialOpen={true}
										colorSettings={[
											{
												value: activeStarColor,
												onChange: (colorValue) =>
													setAttributes({
														activeStarColor: colorValue,
													}),
												label: __("Active Star Color"),
											},
											{
												value: inactiveStarColor,
												onChange: (colorValue) =>
													setAttributes({
														inactiveStarColor: colorValue,
													}),
												label: __("Inactive Star Color"),
											},
											{
												value: starOutlineColor,
												onChange: (colorValue) =>
													setAttributes({
														starOutlineColor: colorValue,
													}),
												label: __("Star Outline Color"),
											},
										]}
									/>
								) : (
									<PanelColorSettings
										title={__("Percentage bar colors", "ultimate-blocks")}
										colorSettings={[
											{
												value: activePercentBarColor,
												onChange: (colorValue) =>
													setAttributes({
														activePercentBarColor: colorValue,
													}),
												label: __("Main Color"),
											},
											{
												value: percentBarColor,
												onChange: (colorValue) =>
													setAttributes({
														percentBarColor: colorValue,
													}),
												label: __("Background Color"),
											},
										]}
									/>
								)}
								{prosConsColorProvides && prosConsColorProvides}
							</PanelBody>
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
							<CustomFontSizePicker
								attrKey={"summaryTitleFontSize"}
								label={__("Summary Title Font", "ultimate-blocks")}
							/>
							<CustomFontSizePicker
								attrKey={"mainTitleFontSize"}
								label={__("Title Font", "ultimate-blocks")}
							/>
						</InspectorControls>
					</>
				)}
				{isSelected && (
					<BlockControls>
						<GenericStyleControl
							attributes={props.attributes}
							setAttributes={setAttributes}
							clipboard={styleClipboard}
							blockName="Review"
						/>
						{editable !== "" && (
							<ToolbarGroup>
								{["left", "center", "right", "justify"].map((a) => (
									<ToolbarButton key={a}
										icon={`editor-${a === "justify" ? a : "align" + a}`}
										label={__(
											(a !== "justify" ? "Align " : "") +
												a[0].toUpperCase() +
												a.slice(1),
										)}
										isActive={getCurrentAlignment(editable) === a}
										onClick={() => setAlignment(editable, a)}
									/>
								))}
							</ToolbarGroup>
						)}
					</BlockControls>
				)}
				{enableReviewSchema &&
					(missingRequiredFields.length > 0 ||
						recommendedFields.length > 0) && (
						<div
							style={{
								display: "flex",
								flexDirection: "column",
								gap: "6px",
								marginBottom: "16px",
							}}
						>
							<p style={{ margin: 0 }}>
								{__(
									"It seems that some schema fields are empty. This may generate Schema errors/warnings for your page — we recommend you fill these fields.",
								)}
							</p>
							{missingRequiredFields.length > 0 && (
								<Notice status="warning" isDismissible={false}>
									<strong>{__("Missing for a valid rich result:")}</strong>{" "}
									{missingRequiredFields.join(", ")}
								</Notice>
							)}
							{recommendedFields.length > 0 && (
								<Notice status="info" isDismissible={false}>
									<strong>{__("Recommended for a richer result:")}</strong>{" "}
									{recommendedFields.join(", ")}
								</Notice>
							)}
							<p style={{ margin: 0, fontSize: "12px", opacity: 0.7 }}>
								{__(
									"P.S. This notice is visible only in the editor, not on the frontend. It will go away once the fields above are filled in.",
								)}
							</p>
						</div>
					)}
				<ReviewBody
					padding={padding}
					margin={margin}
					isSelected={isSelected}
					authorName={authorName}
					itemName={itemName}
					description={description}
					descriptionEnabled={enableDescription}
					blockID={blockID}
					imgID={imgID}
					imgAlt={imgAlt}
					imgURL={imgURL}
					imgPosition={imgPosition}
					enableImage={enableImage}
					valueType={valueType}
					parts={parts}
					starCount={starCount}
					pointScale={pointScale}
					reviewLayout={reviewLayout}
					showPriceBadge={showPriceBadge}
					offerPrice={offerPrice}
					offerCurrency={offerCurrency}
					useSummary={useSummary}
					summaryTitle={summaryTitle}
					summaryDescription={summaryDescription}
					callToActionText={callToActionText}
					callToActionURL={callToActionURL}
					callToActionBackColor={callToActionBackColor}
					callToActionBorderColor={callToActionBorderColor}
					callToActionForeColor={callToActionForeColor}
					ctaAlignment={ctaAlignment}
					inactiveStarColor={inactiveStarColor}
					activeStarColor={activeStarColor}
					activePercentBarColor={activePercentBarColor}
					percentBarColor={percentBarColor}
					selectedStarColor={activeStarColor}
					starOutlineColor={starOutlineColor}
					setAttributes={(newValues) => setAttributes(newValues)}
					setEditable={(val) => setEditable(val)}
					setActiveStarIndex={(val) => setEditedStar(val)}
					activeStarIndex={editedStar}
					alignments={{ titleAlign, authorAlign, descriptionAlign }}
					enableCTA={enableCTA}
					ctaNoFollow={ctaNoFollow}
					imageSize={imageSize}
					ctaFontSize={callToActionFontSize}
					measureCTAFontSize={setCTAFontSize}
					ctaOpenInNewTab={ctaOpenInNewTab}
					ctaIsSponsored={ctaIsSponsored}
					block={block}
					summaryTitleFontSize={summaryTitleFontSize}
					mainTitleFontSize={mainTitleFontSize}
					proWrapperStyles={proWrapperStyles}
					wrapperRef={reviewWrapperRef}
				>
					{prosCons && prosCons}
					{reviewExtras && reviewExtras}
				</ReviewBody>
				{isSelected && (
					// Rendered after ReviewBody so that the pro panels (pros and cons,
					// best for and specs) come before it and the schema panel stays last.
					<InspectorControls group="settings">
						<PanelBody title={__("Review schema", "ultimate-blocks")} initialOpen={false}>
							<PanelRow>
								<label htmlFor="ub-review-schema-toggle">
									{__("Enable review schema")}
								</label>
								<FormToggle
									id="ub-review-schema-toggle"
									label={__("Enable review schema")}
									checked={enableReviewSchema}
									onChange={() => {
										let newAttributes = {
											enableReviewSchema: !enableReviewSchema,
										};
										if (enableReviewSchema) {
											newAttributes = Object.assign(newAttributes, {
												enableImage: false,
												enableDescription: false,
											});
										}
										setAttributes(newAttributes);
									}}
								/>
							</PanelRow>
							{enableReviewSchema && (
								<>
									<SelectControl
										label={__("Item type")}
										value={itemType}
										onChange={(itemType) => {
											setAttributes({ itemType });
											if (itemType === "Movie") {
												setAttributes({
													enableImage: true,
												});
											}
											if (itemType === "Course") {
												setAttributes({
													enableDescription: true,
												});
											}
											if (
												!subtypeCategories.hasOwnProperty(itemType) ||
												!subtypeCategories[itemType].includes(itemSubtype)
											) {
												setAttributes({
													itemSubtype: "",
													itemSubsubtype: "",
												});
											}
										}}
										options={[
											"Book",
											"Course",
											"CreativeWorkSeason",
											"CreativeWorkSeries",
											"Episode",
											"Event",
											"Game",
											"LocalBusiness",
											"MediaObject",
											"Movie",
											"MusicPlaylist",
											"MusicRecording",
											"Organization",
											"Product",
											"SoftwareApplication",
										].map((a) => ({
											label: a,
											value: a,
										}))}
									/>
									{itemType === "Product" && (
										<>
											<PanelRow>
												<label htmlFor="ub-review-product-review-toggle">
													{__("Include review", "ultimate-blocks")}
												</label>
												<FormToggle
													id="ub-review-product-review-toggle"
													label={__("Include review", "ultimate-blocks")}
													checked={enableProductReview}
													onChange={() =>
														setAttributes({
															enableProductReview: !enableProductReview,
														})
													}
												/>
											</PanelRow>
											<PanelRow>
												<label htmlFor="ub-review-aggregate-rating-toggle">
													{__("Include aggregate rating", "ultimate-blocks")}
												</label>
												<FormToggle
													id="ub-review-aggregate-rating-toggle"
													label={__(
														"Include aggregate rating",
														"ultimate-blocks",
													)}
													checked={enableAggregateRating}
													onChange={() =>
														setAttributes({
															enableAggregateRating: !enableAggregateRating,
														})
													}
												/>
											</PanelRow>
											<p className="ub-review-schema-hint">
												{__(
													"Google reports the review and the aggregate rating as separate items, so turning both on doubles the item count reported for the page.",
													"ultimate-blocks",
												)}
											</p>
										</>
									)}
									{subtypeCategories.hasOwnProperty(itemType) && (
										<SelectControl
											label={__("Item subtype")}
											value={itemSubtype}
											onChange={(itemSubtype) => {
												setAttributes({
													itemSubtype,
												});
												if (itemSubtype === "VideoObject") {
													setAttributes({
														enableImage: true,
													});
												}
												if (
													!subsubtypes.hasOwnProperty(itemSubtype) ||
													!subsubtypes[itemSubtype].includes(itemSubsubtype)
												) {
													setAttributes({
														itemSubsubtype: "",
													});
												}
											}}
											options={["", ...subtypeCategories[itemType]].map(
												(a) => ({
													label: a,
													value: a,
												}),
											)}
										/>
									)}
									{subsubtypes.hasOwnProperty(itemSubtype) && (
										<SelectControl
											label={__("Item subsubtype")}
											value={itemSubsubtype}
											onChange={(itemSubsubtype) =>
												setAttributes({
													itemSubsubtype,
												})
											}
											options={["", ...subsubtypes[itemSubtype]].map((a) => ({
												label: a,
												value: a,
											}))}
										/>
									)}
								</>
							)}
							{enableReviewSchema && (
								<>
									{itemTypeExtras}
									<TextControl
										label={__("Review publisher")}
										value={reviewPublisher}
										onChange={(reviewPublisher) =>
											setAttributes({ reviewPublisher })
										}
									/>
									<p>{__("Review publication date")}</p>
									<DatePicker
										currentDate={reviewPublicationDate * 1000}
										onChange={(newDate) =>
											setAttributes({
												reviewPublicationDate: Math.floor(
													Date.parse(newDate) / 1000,
												),
											})
										}
									/>
									{["Event", "Product", "SoftwareApplication"].includes(
										itemType,
									) && (
										<PanelBody title={__("Offer")}>
											<SelectControl
												label={__("Offer Type")}
												value={offerType}
												options={["Offer", "Aggregate Offer"].map((a) => ({
													label: __(a),
													value: a.replace(" ", ""),
												}))}
												onChange={(offerType) =>
													setAttributes({
														offerType,
													})
												}
											/>
											<TextControl
												label={__("Offer Currency")}
												value={offerCurrency}
												onChange={(offerCurrency) =>
													setAttributes({
														offerCurrency,
													})
												}
											/>
											{offerType === "Offer" ? (
												<>
													<TextControl
														label={__("Offer Price")}
														value={offerPriceRaw}
														onChange={(val) => {
															if (!isNaN(Number(val))) {
																setAttributes({
																	offerPrice: Number(val),
																});
																setOfferPriceRaw(val);
															}
														}}
													/>
													<SelectControl
														label={__("Offer Status")}
														value={offerStatus}
														options={[
															"Discontinued",
															"In Stock",
															"In Store Only",
															"Limited Availability",
															"Online Only",
															"Out Of Stock",
															"Pre Order",
															"Pre Sale",
															"Sold Out",
														].map((a) => ({
															label: __(a),
															value: a.replace(/ /g, ""),
														}))}
														onChange={(offerStatus) =>
															setAttributes({
																offerStatus,
															})
														}
													/>
													<ToggleControl
														label={__("Offer expiration")}
														checked={offerExpiry > 0}
														onChange={() =>
															setAttributes({
																offerExpiry: offerExpiry
																	? 0
																	: 60 *
																		(10080 + Math.ceil(Date.now() / 60000)), //default to one week from Date.now() when enabled
															})
														}
													/>
													{offerExpiry > 0 && (
														<DatePicker
															currentDate={offerExpiry * 1000}
															onChange={(newDate) =>
																setAttributes({
																	offerExpiry: Math.floor(
																		Date.parse(newDate) / 1000,
																	),
																})
															}
														/>
													)}
												</>
											) : (
												<>
													<TextControl
														label={__("Offer Count")}
														value={offerCount}
														onChange={(val) =>
															setAttributes({
																offerCount: Number(val),
															})
														}
													/>
													<TextControl
														label={__(
															`Lowest Available Price (${offerCurrency})`,
														)}
														value={offerLowPriceRaw}
														onChange={(val) => {
															if (!isNaN(val)) {
																setOfferLowPriceRaw(val);
																setAttributes({
																	offerLowPrice: Number(val),
																});
															}
														}}
													/>
													<TextControl
														label={__(
															`Highest Available Price (${offerCurrency})`,
														)}
														value={offerHighPriceRaw}
														onChange={(val) => {
															if (!isNaN(val)) {
																setOfferHighPriceRaw(val);
																setAttributes({
																	offerHighPrice: Number(val),
																});
															}
														}}
													/>
												</>
											)}
										</PanelBody>
									)}
								</>
							)}
						</PanelBody>
					</InspectorControls>
				)}
			</WrapperContextTag>
		</div>
	);
}

registerPluginBlock(metadata.name, {
	...metadata,
	icon,
	example: {},
	attributes: metadata.attributes,
	edit: (props) => {
		const { block, rootBlockClientId } = useSelect(
			(select) => {
				const { getBlock, getBlockRootClientId } = select("core/block-editor");
				const block = getBlock(props.clientId);

				return {
					block,
					rootBlockClientId: getBlockRootClientId(block.clientId),
				};
			},
			[props.clientId]
		);

		return (
			<ReviewMain
				{...props}
				block={block}
				rootBlockClientId={rootBlockClientId}
			/>
		);
	},
	save,
	deprecated: [
		updateFrom(version_1_1_2),
		updateFrom(version_1_1_4),
		updateFrom(version_1_1_5),
	],
});
