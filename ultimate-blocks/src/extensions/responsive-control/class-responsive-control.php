<?php

/**
 * Handle Responsive control frontend.
 */
class Ultimate_Blocks_Responsive_Control  {
    public function __construct(){
        add_filter( "render_block", array( $this, 'ub_render_responsive_control' ), 10, 2 );
    }


    public function ub_render_responsive_control($content, $block){
        // Check if the block name starts with 'ub/'
        $block_name = isset($block['blockName']) ? $block['blockName'] : "";
        if (strpos($block_name, 'ub/') !== 0) {
            return $content;
        }

        $attributes = isset($block['attrs']) ? $block['attrs'] : array();
        // Prepare classes based on attributes
        $classes = array();

        if (isset($attributes['isHideOnMobile']) && $attributes['isHideOnMobile']) {
            $classes[] = 'ub-hide-on-mobile';
        }
        if (isset($attributes['isHideOnTablet']) && $attributes['isHideOnTablet']) {
            $classes[] = 'ub-hide-on-tablet';
        }
        if (isset($attributes['isHideOnDesktop']) && $attributes['isHideOnDesktop']) {
            $classes[] = 'ub-hide-on-desktop';
        }

        // Nothing to add means nothing to do. Returning the content untouched
        // keeps this filter off the rendered HTML of every block when no hide
        // option is set, which is the common case. The old code re-serialized
        // the markup through DOMDocument regardless, which was both slow and
        // unsafe: libxml rewrites attribute quoting, so a value that WordPress
        // had safely escaped could get its escaping stripped.
        $classes = array_filter($classes);
        if (empty($classes) || empty($content)) {
            return $content;
        }

        // WP_HTML_Tag_Processor only touches the class attribute of the matched
        // tag; it never reparses or re-serializes the rest of the markup, so the
        // escaping of any inner content (including user comments) stays intact.
        if (!class_exists('WP_HTML_Tag_Processor')) {
            return $this->add_classes_legacy($content, $classes);
        }

        // Add the hide classes to the first element that already carries a
        // class attribute, matching the previous behaviour.
        $processor = new WP_HTML_Tag_Processor($content);
        while ($processor->next_tag()) {
            if (null === $processor->get_attribute('class')) {
                continue;
            }
            foreach ($classes as $class) {
                $processor->add_class($class);
            }
            break;
        }

        return $processor->get_updated_html();
	}

    /**
     * Fallback for WordPress older than 6.2, which has no WP_HTML_Tag_Processor.
     * Rewrites only the value of the first class attribute and leaves every
     * other byte of the markup as it was, so no escaping is lost.
     *
     * @param string   $content Rendered block HTML.
     * @param string[] $classes Classes to add.
     * @return string
     */
    private function add_classes_legacy($content, $classes) {
        // Comments, scripts and styles are matched first and returned as-is so
        // a "class=" inside them is never mistaken for the block wrapper.
        $done    = false;
        $updated = preg_replace_callback(
            '/<!--.*?-->|<script\b.*?<\/script>|<style\b.*?<\/style>|(<[a-zA-Z][^>]*?\sclass=)(["\'])([^"\']*)\2/is',
            function ($matches) use ($classes, &$done) {
                if ($done || empty($matches[1])) {
                    return $matches[0];
                }
                $done     = true;
                $existing = preg_split('/\s+/', trim($matches[3]), -1, PREG_SPLIT_NO_EMPTY);
                $merged   = array_unique(array_merge($existing, $classes));
                return $matches[1] . $matches[2] . implode(' ', $merged) . $matches[2];
            },
            $content
        );

        return null === $updated ? $content : $updated;
    }
}
new Ultimate_Blocks_Responsive_Control();
