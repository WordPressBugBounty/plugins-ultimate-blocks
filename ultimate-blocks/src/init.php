<?php
/**
 * Blocks Initializer
 *
 * Enqueue CSS/JS of all the blocks.
 *
 * @since    1.0.0
 * @package CGB
 */

// Exit if accessed directly.

use PHPUnit\Event\Runtime\PHP;
use Ultimate_Blocks\includes\Editor_Data_Manager;

use function Ultimate_Blocks\includes\get_border_css;

require_once dirname(__DIR__) . '/src/extensions/extension-manager.php';
require_once dirname(__DIR__) . '/includes/ultimate-blocks-styles-css-generator.php';

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'get_current_screen' ) ) {
	require_once( ABSPATH . 'wp-admin/includes/screen.php' );
}

// The Font Awesome icon set is a large file, so it is loaded only when a block
// (of this plugin or of Ultimate Blocks Pro) first draws an icon.
spl_autoload_register(
	function ( $class_name ) {
		if ( 'Ultimate_Blocks_IconSet' === $class_name ) {
			require_once __DIR__ . '/class-ultimate-blocks-icon-set.php';
		}
	}
);
/**
 * The padding and margin CSS of a block as a string, with the margin always
 * !important.
 *
 * @param array $attributes       Block attributes.
 * @param bool  $paddingImportant Add !important to the padding too.
 * @return string CSS declarations.
 */
function ub_get_spacing_styles( $attributes, $paddingImportant = false ) {
	return Ultimate_Blocks\includes\generate_css_string(
		Ultimate_Blocks\includes\get_spacing_styles( $attributes, $paddingImportant, true )
	);
}

/**
 * Check if the current page is the Gutenberg block editor.
 * @return bool
 */
function ub_check_is_gutenberg_page() {

	// The Gutenberg plugin is on.
	if ( function_exists( 'is_gutenberg_page' ) && is_gutenberg_page() ) {
		return true;
	}

	// Gutenberg page on WordPress 5+.
	$current_screen = get_current_screen();
	if ( $current_screen !== null && method_exists( $current_screen,
					'is_block_editor' ) && $current_screen->is_block_editor() ) {
		return true;
	}

	return false;

}

/**
 * Enqueue Gutenberg block assets for both frontend + backend.
 *
 * `wp-blocks`: includes block type registration and related functions.
 *
 * @since 1.0.0
 */
function ub_load_assets() {
	wp_register_style(
			'ultimate_blocks-cgb-style-css', // Handle.
			plugins_url( 'dist/blocks.style.build.css', dirname( __FILE__ ) ), // Block style CSS.
			array(), // Dependency to include the CSS after it.
			Ultimate_Blocks_Constants::plugin_version()  // Version: latest version number.
	);
}
add_action( "init", "ub_load_assets" );
/**
 * Google font picked in an Advanced Heading block, or '' when it uses the theme font.
 *
 * The editor saves the theme's computed font stack (for example
 * "Manrope, sans-serif") when no font is picked, "Default" means the theme
 * font, and older blocks have no fontFamily at all. None of those are Google
 * fonts, so only a single family name is returned.
 *
 * @param array $block parsed block.
 *
 * @return string font family name or ''
 */
function ub_advanced_heading_google_font( $block ) {
	$font = isset( $block['attrs']['fontFamily'] ) ? trim( (string) $block['attrs']['fontFamily'] ) : '';

	if ( '' === $font || 'Default' === $font || false !== strpos( $font, ',' ) ) {
		return '';
	}

	return $font;
}

function ub_advanced_heading_add_assets( $fontList ) {
	$fontList = array_unique( array_filter( $fontList ) );

	if ( empty( $fontList ) ) {
		return;
	}

	wp_enqueue_style( 'ultimate_blocks-advanced-heading-fonts',
			'https://fonts.googleapis.com/css?family=' . join( '|', str_replace( ' ', '+', $fontList ) ) );
}

function ub_generate_widget_block_list( $output = false ) {
	static $blockList = array();
	require_once plugin_dir_path( __FILE__ ) . 'common.php';

	if ( ! $output ) {
		$widget_elements = get_option( 'widget_block' );
		foreach ( (array) $widget_elements as $key => $widget_element ) {
			if ( ! empty( $widget_element['content'] ) ) {

				$widget_blocks = ub_getPresentBlocks( $widget_element['content'] );

				foreach ( $widget_blocks as $block ) {
					$blockList[] = $block;
				}
			}
		}
	}

	return $blockList;
}

function ultimate_blocks_cgb_block_assets() {
	// Styles.
	if ( is_singular() and has_blocks() ) {
		require_once plugin_dir_path( __FILE__ ) . 'common.php';

		$main_assets_loaded = false;

		$advanced_heading_font_list = array();

		$widget_blocks = ub_generate_widget_block_list();

		foreach ( $widget_blocks as $block ) {
			if ( strpos( $block['blockName'], 'ub/' ) === 0 ) {

				if ( ! $main_assets_loaded ) {
					ub_load_assets();
					$main_assets_loaded = true;
				}

				if ( strpos( $block['blockName'], 'ub/advanced-heading' ) === 0 ) {
					$advanced_heading_font_list[] = ub_advanced_heading_google_font( $block );
				}
			}
		}

		if ( ! ( $main_assets_loaded ) ) {
			$presentBlocks = ub_getPresentBlocks();

			foreach ( $presentBlocks as $block ) {
				if ( strpos( $block['blockName'], 'ub/' ) === 0 ) {

					if ( ! $main_assets_loaded ) {
						ub_load_assets();
						$main_assets_loaded = true;
					}

					if ( strpos( $block['blockName'], 'ub/advanced-heading' ) === 0 ) {
						$advanced_heading_font_list[] = ub_advanced_heading_google_font( $block );
					}
				}
			}
		}

		ub_advanced_heading_add_assets( $advanced_heading_font_list );

	} elseif ( ub_check_is_gutenberg_page() ) {
		ub_load_assets();
	}
} // End function ultimate_blocks_cgb_block_assets().

// Hook: Frontend assets.
add_action( 'enqueue_block_assets', 'ultimate_blocks_cgb_block_assets' );

/**
 * Register the icon library of the Icon block as a script of its own.
 *
 * It holds the icon packs and is exposed as window.ultimateBlocks.iconLibrary.
 * The editor scripts of this plugin and of Ultimate Blocks Pro list the handle
 * as a dependency, so the library loads once, before them.
 *
 * @return void
 */
function ultimate_blocks_register_icon_library() {
	$asset_path = ULTIMATE_BLOCKS_PATH . 'dist/icon-library.build.asset.php';
	$asset      = file_exists( $asset_path )
		? require $asset_path
		: array(
			'dependencies' => array( 'wp-element', 'wp-components', 'wp-i18n', 'wp-primitives', 'lodash' ),
			'version'      => ULTIMATE_BLOCKS_VERSION,
		);

	wp_register_script(
		'ultimate-blocks-icon-library',
		trailingslashit( ULTIMATE_BLOCKS_URL ) . 'dist/icon-library.build.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);
}

add_action( 'init', 'ultimate_blocks_register_icon_library' );

/**
 * Register Font Awesome's solid and brand icon packs as a script of their own.
 *
 * Exposed as window.ultimateBlocks.fontAwesome. The editor scripts of this
 * plugin and of Ultimate Blocks Pro list the handle as a dependency, so the
 * packs load once. Ultimate Blocks Pro checks that this handle is registered to
 * tell whether this plugin is recent enough for it.
 *
 * @return void
 */
function ultimate_blocks_register_font_awesome() {
	$asset_path = ULTIMATE_BLOCKS_PATH . 'dist/font-awesome.build.asset.php';
	$asset      = file_exists( $asset_path )
		? require $asset_path
		: array(
			'dependencies' => array(),
			'version'      => ULTIMATE_BLOCKS_VERSION,
		);

	wp_register_script(
		'ultimate-blocks-font-awesome',
		trailingslashit( ULTIMATE_BLOCKS_URL ) . 'dist/font-awesome.build.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);
}

add_action( 'init', 'ultimate_blocks_register_font_awesome' );

/**
 * Legacy block names used by the post open in the editor.
 *
 * These old names are kept only so posts made with very old versions still
 * open. They are registered with block API version 1, which makes WordPress log
 * a deprecation warning for each of them on every editor load. In the post
 * editor only the legacy blocks the post (or a synced pattern in it) uses are
 * registered. Where the content is not known, such as the site editor or the
 * widgets screen, every legacy block stays registered as before.
 *
 * @return string[]|string legacy block names, or "all"
 */
function ultimate_blocks_legacy_blocks_in_editor() {
	$legacy_blocks = array(
		'ub/button-block',
		'ub/call-to-action',
		'ub/content-filter',
		'ub/content-filter-entry',
		'ub/content-toggle',
		'ub/content-toggle-panel',
		'ub/feature-box',
		'ub/icon-innerblock',
		'ub/notification-box',
		'ub/number-box',
		'ub/star-rating',
		'ub/tab',
		'ub/tabbed-content',
		'ub/table-of-contents',
		'ub/testimonial-block',
	);

	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	$post   = get_post();

	if ( ! $screen || 'post' !== $screen->base || ! $post ) {
		return 'all';
	}

	// The post itself, plus the synced patterns it shows (two levels deep).
	$content = $post->post_content;
	$checked = array();
	for ( $level = 0; $level < 2; $level++ ) {
		if ( ! preg_match_all( '/<!--\s+wp:block\s+\{[^}]*"ref":(\d+)/', $content, $refs ) ) {
			break;
		}
		foreach ( array_unique( $refs[1] ) as $ref ) {
			if ( isset( $checked[ $ref ] ) ) {
				continue;
			}
			$checked[ $ref ] = true;
			$pattern         = get_post( (int) $ref );
			if ( $pattern && 'wp_block' === $pattern->post_type ) {
				$content .= $pattern->post_content;
			}
		}
	}

	$found = array();
	foreach ( $legacy_blocks as $name ) {
		// "wp:ub/tab" must not match "wp:ub/tab-block", so a space or "/" follows the name.
		if ( preg_match( '#<!--\s+wp:' . preg_quote( $name, '#' ) . '[\s/]#', $content ) ) {
			$found[] = $name;
		}
	}

	return $found;
}

/**
 * Enqueue Gutenberg block assets for backend editor.
 *
 * `wp-blocks`: includes block type registration and related functions.
 * `wp-element`: includes the WordPress Element abstraction for describing the structure of your blocks.
 * `wp-i18n`: To internationalize the block's text.
 *
 * @since 1.0.0
 */
function ultimate_blocks_cgb_editor_assets() {
	// Scripts.
	wp_register_script(
			'ultimate_blocks-cgb-block-js', // Handle.
			plugins_url( '/dist/blocks.build.js', dirname( __FILE__ ) ),
			// Block.build.js: We register the block here. Built with Webpack.
			array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-editor', 'wp-api', 'lodash', 'ultimate-blocks-icon-library', 'ultimate-blocks-font-awesome' ), // Dependencies, defined above.
			Ultimate_Blocks_Constants::plugin_version(), true  // Version: latest version number.
	);

	// Legacy block types are registered only when the edited post uses them.
	wp_add_inline_script(
		'ultimate_blocks-cgb-block-js',
		'window.ubLegacyBlocks = ' . wp_json_encode( ultimate_blocks_legacy_blocks_in_editor() ) . ';',
		'before'
	);

	$extensions = get_option('ultimate_blocks_extensions');
	wp_localize_script( 'ultimate_blocks-cgb-block-js', 'ub_extensions', $extensions );
	Editor_Data_Manager::get_instance()->attach_editor_data( [], 'ultimate_blocks-cgb-block-js' );

	wp_enqueue_script(
			'ultimate_blocks-cgb-deactivator-js', // Handle.
			plugins_url( '/includes/assets/js/deactivator.js', dirname( __FILE__ ) ),
			// Block.build.js: We register the block here. Built with Webpack.
			array( 'wp-editor', 'wp-blocks', 'wp-i18n', 'wp-element' ), // Dependencies, defined above.
			Ultimate_Blocks_Constants::plugin_version(), // Version: latest version number.
			true
	);

} // End function ultimate_blocks_cgb_editor_assets().

/**
 * Register the editor stylesheet of the blocks.
 *
 * The blocks name it as their editorStyle in block.json. WordPress gathers the
 * styles of the editor iframe before enqueue_block_editor_assets runs, so while the
 * handle was registered there it was missing from the iframe, and the editor copied
 * it in with a console warning ("ultimate_blocks-cgb-block-editor-css-css was added
 * to the iframe incorrectly").
 *
 * @return void
 */
function ultimate_blocks_register_editor_style() {
	wp_register_style(
			'ultimate_blocks-cgb-block-editor-css', // Handle.
			plugins_url( 'dist/blocks.editor.build.css', dirname( __FILE__ ) ), // Block editor CSS.
			array( 'wp-edit-blocks' ), // Dependency to include the CSS after it.
			Ultimate_Blocks_Constants::plugin_version() // Version: latest version number
	);
}

add_action( 'init', 'ultimate_blocks_register_editor_style' );

// Hook: Editor assets.
add_action( 'enqueue_block_editor_assets', 'ultimate_blocks_cgb_editor_assets' );


function ub_register_settings() {
	register_setting( 'ub_settings', 'ub_icon_choices', array(
			'type'         => 'string',
			'show_in_rest' => true,
			'default'      => '' //value should be in json
	) );
}

add_action( 'init', 'ub_register_settings' );


/**
 * Rank Math ToC Plugins List.
 */
add_filter( 'rank_math/researches/toc_plugins', function ( $toc_plugins ) {
	$toc_plugins['ultimate-blocks/ultimate-blocks.php'] = 'Ultimate Blocks';

	return $toc_plugins;
} );

// Click to Tweet Block.
require_once plugin_dir_path( __FILE__ ) . 'blocks/click-to-tweet/block.php';

// Social Share Block.
require_once plugin_dir_path( __FILE__ ) . 'blocks/social-share/block.php';

// Content toggle Block.
require_once plugin_dir_path( __FILE__ ) . 'blocks/content-toggle/block.php';

// Tabbed Content Block.
require_once plugin_dir_path( __FILE__ ) . 'blocks/tabbed-content/block.php';

// Progress Bar Block.
require_once plugin_dir_path( __FILE__ ) . 'blocks/progress-bar/block.php';

// Countdown Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/countdown/block.php';

// Image Slider Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/image-slider/block.php';

// Table of Contents Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/table-of-contents/block.php';

// Button Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/button/block.php';

// Content Filter Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/content-filter/block.php';

// Call to Action Block
require_once plugin_dir_path( __FILE__ ) . 'blocks/call-to-action/block.php';

// Feature Box
require_once plugin_dir_path( __FILE__ ) . 'blocks/feature-box/block.php';

// Notification Box
require_once plugin_dir_path( __FILE__ ) . 'blocks/notification-box/block.php';

// Number Box
require_once plugin_dir_path( __FILE__ ) . 'blocks/number-box/block.php';

// Star Rating
require_once plugin_dir_path( __FILE__ ) . 'blocks/star-rating/block.php';

// Testimonial
require_once plugin_dir_path( __FILE__ ) . 'blocks/testimonial/block.php';

// Review
require_once plugin_dir_path( __FILE__ ) . 'blocks/review/block.php';

// Divider
require_once plugin_dir_path( __FILE__ ) . 'blocks/divider/block.php';

//Post-Grid
require_once plugin_dir_path( __File__ ) . 'blocks/post-grid/block.php';

//Styled Box
require_once plugin_dir_path( __FILE__ ) . 'blocks/styled-box/block.php';

//Expand
require_once plugin_dir_path( __FILE__ ) . 'blocks/expand/block.php';

// Styled List
require_once plugin_dir_path( __FILE__ ) . 'blocks/styled-list/block.php';

// How To
require_once plugin_dir_path( __FILE__ ) . 'blocks/how-to/block.php';

// Advanced Heading
require_once plugin_dir_path( __FILE__ ) . 'blocks/advanced-heading/block.php';

// Advanced Video
require_once plugin_dir_path( __FILE__ ) . 'blocks/advanced-video/block.php';

// Icon
require_once plugin_dir_path( __FILE__ ) . 'blocks/icon/block.php';

// Counter
require_once plugin_dir_path( __FILE__ ) . 'blocks/counter/block.php';

// Image
require_once plugin_dir_path( __FILE__ ) . 'blocks/image/block.php';

// Author Bio
require_once plugin_dir_path( __FILE__ ) . 'blocks/author-bio/block.php';

// Image Comparison
require_once plugin_dir_path( __FILE__ ) . 'blocks/image-comparison/block.php';

/**
 * Innerblocks.
 */
// icon innerblock
require_once plugin_dir_path( __FILE__ ) . 'blocks/icon-inner/block.php';
