/**
 * Font Awesome's solid and brand icon packs, built as a script of their own
 * ("ultimate-blocks-font-awesome") and exposed as
 * window.ultimateBlocks.fontAwesome. The editor scripts of Ultimate Blocks and
 * Ultimate Blocks Pro import the packs by their npm names; webpack turns those
 * imports into this global and lists the handle as a dependency, so the packs
 * load once and not once per plugin.
 *
 * The packs are imported here through aliases, because their npm names are the
 * ones webpack replaces with the global.
 */
export * as solid from "$FontAwesomeSolid";
export * as brands from "$FontAwesomeBrands";
