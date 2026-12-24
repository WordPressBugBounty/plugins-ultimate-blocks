<?php

if(!function_exists('ub_checkInnerBlocks')){
    function ub_checkInnerBlocks( $block ) {
        static $currentBlocks = [];

        $currentBlockArray = [$block];

        if( $block['blockName'] == 'core/block' ) { //reusable block
			$currentBlockArray = parse_blocks( get_post_field( 'post_content', $block['attrs']['ref'] ) );
        }

		foreach($currentBlockArray as $current){
			if( $current['blockName'] != '' ) {
				array_push( $currentBlocks, $current );
				if( count( $current['innerBlocks'] ) > 0 ){
					foreach( $current['innerBlocks'] as $innerBlock ) {
						ub_checkInnerBlocks( $innerBlock );
					}
				}
			}
		}

        return $currentBlocks;
    }
}

if(!function_exists('ub_getPresentBlocks')){
    function ub_getPresentBlocks($block_array = null){
        $presentBlocks = [];

        $post_array = get_post();

        if($post_array || $block_array){
            foreach(parse_blocks( $block_array ?: $post_array->post_content ) as $block){
                $presentBlocks = ub_checkInnerBlocks($block);
            }
        }

        return $presentBlocks;
    }
}

if(!function_exists('ub_generateStarDisplay')){
	function ub_generateStarDisplay($value, $limit, $id, $inactiveStarColor, $activeStarColor = '#eeee00',
		 	$starOutlineColor = '#000000', $className = '', $maskName = '', $size = 20){
		$stars = '';

		// Block attributes reach this function unchecked, so numbers are cast and
		// every string is escaped before it goes into the markup.
		$value = (float) $value;
		$limit = max( 0, (int) $limit );
		$mask_prefix = esc_attr( $maskName . $id );

		$starRoute = "m0.75,56.89914l56.02207,0l17.31126,-56.14914l17.31126,56.14914l56.02206,0l-45.32273,34.70168l17.31215,56.14914l-45.32274,-34.70262l-45.32274,34.70262l17.31215,-56.14914l-45.32274,-34.70168z";

		for ( $current = 0; $current < $limit; $current++ ) {
			$stars .= '<svg xmlns="http://www.w3.org/2000/svg" height="' . esc_attr($size) . '" width="' . esc_attr($size) . '" viewBox="0 0 150 150">
			<defs><mask id="' . $mask_prefix . '-' . $current
			. '"><rect height="150" width="' . ($value - $current > 0 ?
				($value - $current < 1 ? $value - $current : 1) : 0) * 150
			. '" y="0" x="0" fill="#fff"/></mask></defs> <path fill="' . esc_attr($inactiveStarColor) . '" stroke-width="2.5"
			d="' . $starRoute . '"
			stroke="' . esc_attr($starOutlineColor) . '"/><path class="star" id="star' . $current .
			'" mask="url(#' . $mask_prefix . '-' . $current . ')" fill="' . esc_attr($activeStarColor) . '" strokeWidth="2.5"
			d="' . $starRoute . '" stroke="' . esc_attr($starOutlineColor) . '"/>
			</svg>';
		}

		return '<div class="' . esc_attr($className) . '">' . $stars . '</div>';
	}
}

if ( ! function_exists( 'ub_get_video_embed_kses_tags' ) ) {
	function ub_get_video_embed_kses_tags() {
		return array(
			'iframe' => array(
				'src'             => true,
				'width'           => true,
				'height'          => true,
				'frameborder'     => true,
				'allowfullscreen' => true,
				'allow'           => true,
				'title'           => true,
				'loading'         => true,
				'referrerpolicy'  => true,
			),
			'video'  => array(
				'src'      => true,
				'width'    => true,
				'height'   => true,
				'controls' => true,
				'autoplay' => true,
				'muted'    => true,
				'loop'     => true,
				'preload'  => true,
				'poster'   => true,
				'class'    => true,
				'id'       => true,
			),
			'source' => array(
				'src'  => true,
				'type' => true,
			),
			'div'    => array(
				'class' => true,
				'id'    => true,
				'style' => true,
			),
		);
	}
}
