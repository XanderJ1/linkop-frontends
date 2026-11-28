/**
 * How the page backdrop looks, so shared chrome like the navbar can match it:
 * `dark` = light text on a dark backdrop (e.g. a dark event theme on the create page),
 * `fixed` = the backdrop keeps its real colors in dark mode, so the chrome should too.
 */
export const pageTone = $state({ dark: false, fixed: false });
