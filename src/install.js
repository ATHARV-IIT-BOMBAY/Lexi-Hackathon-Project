/** Safari on an iPad erases what a site has saved after a week without a visit, unless it is on the Home Screen. */
export const inSafariTab = () => navigator.standalone === false && navigator.maxTouchPoints > 1;
