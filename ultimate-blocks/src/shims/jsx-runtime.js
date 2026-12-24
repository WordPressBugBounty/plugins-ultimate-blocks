/**
 * Automatic JSX runtime shim.
 *
 * `@wordpress/dependency-extraction-webpack-plugin` v3 only externalizes bare
 * `react` and `react-dom` requests, not `react/jsx-runtime`. Any dependency
 * compiled with the automatic JSX runtime therefore gets React's own copy of
 * the runtime inlined into our bundle, and that inlined copy tags the elements
 * it creates for the React version it was built against.
 *
 * React 19 renamed the element marker from `react.element` to
 * `react.transitional.element`, so elements produced by an inlined React 18
 * runtime are unrecognisable to the React 19 that WordPress now loads, and
 * rendering them throws "Objects are not valid as a React child".
 *
 * Routing the automatic runtime through `@wordpress/element` guarantees every
 * element is created by the single React instance WordPress provides, whichever
 * version that happens to be.
 *
 * Once this plugin's minimum supported WordPress version is 6.6 or later, this
 * shim can be dropped in favour of externalizing `react/jsx-runtime` to the
 * `react-jsx-runtime` script handle that WordPress registers from 6.6 onwards.
 */
import { createElement, Fragment } from '@wordpress/element';

/**
 * Add the key the automatic runtime passes separately back into the props.
 *
 * @param {Object} config   element props
 * @param {*}      maybeKey key supplied separately by the automatic runtime
 * @return {Object} props for createElement
 */
const withKey = (config, maybeKey) =>
	maybeKey === undefined ? config : { ...config, key: maybeKey };

/**
 * Create an element whose children may be a dynamic list.
 *
 * `createElement` copies `config` into props and pulls `key` out of it, so
 * forwarding `config` untouched preserves `children` exactly as the automatic
 * runtime built it, including any keys already assigned to them. A children
 * array passed this way is a list (from `.map()` and the like), so React asks
 * for a key on each item, as it does with its own runtime.
 *
 * @param {*}      type     element type
 * @param {Object} config   element props, including `children`
 * @param {*}      maybeKey key supplied separately by the automatic runtime
 * @return {Object} react element
 */
const jsx = (type, config, maybeKey) =>
	createElement(type, withKey(config, maybeKey));

/**
 * Create an element whose children are written out one by one in JSX.
 *
 * The automatic runtime calls `jsxs` when an element has several children
 * written next to each other, like `<div><A /><B /></div>`, and gives them as
 * one array. Those are not a list and need no keys, but handing the array to
 * `createElement` as `children` makes React treat it as one and log "Each
 * child in a list should have a unique key prop". Passing the children as
 * separate arguments is how `createElement` is told they are written out.
 *
 * @param {*}      type     element type
 * @param {Object} config   element props, including `children`
 * @param {*}      maybeKey key supplied separately by the automatic runtime
 * @return {Object} react element
 */
const jsxs = (type, config, maybeKey) => {
	const { children, ...props } = config;

	if (!Array.isArray(children) || children.length < 2) {
		return jsx(type, config, maybeKey);
	}

	return createElement(type, withKey(props, maybeKey), ...children);
};

/**
 * Development runtime entry: the fourth argument says whether the children
 * were written out one by one.
 *
 * @param {*}       type             element type
 * @param {Object}  config           element props, including `children`
 * @param {*}       maybeKey         key supplied separately by the runtime
 * @param {boolean} isStaticChildren true when children were written out
 * @return {Object} react element
 */
const jsxDEV = (type, config, maybeKey, isStaticChildren) =>
	isStaticChildren ? jsxs(type, config, maybeKey) : jsx(type, config, maybeKey);

export { jsx, jsxs, jsxDEV, Fragment };
