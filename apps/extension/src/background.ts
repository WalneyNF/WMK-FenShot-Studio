/**
 * Keeps the opt-in Kibitzo button's content script in step with the
 * user's site access. Needed because Firefox closes the popup while its
 * permission prompt is open, so the popup cannot finish the registration
 * itself; and because access can be revoked from the browser's own
 * extension settings, where the popup never runs.
 */

import { syncSiteButton } from "./site-access";

// Chrome: keep the monitor in a persistent side panel instead of a popup
// that disappears as soon as the user returns to the chess page.
if (chrome.sidePanel?.setPanelBehavior) {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
}

const sync = () => void syncSiteButton().catch(() => undefined);

chrome.permissions.onAdded.addListener(sync);
chrome.permissions.onRemoved.addListener(sync);
chrome.runtime.onInstalled.addListener(sync);
