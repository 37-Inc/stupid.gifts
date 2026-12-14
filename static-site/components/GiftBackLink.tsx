"use client";

import { useSyncExternalStore } from "react";

// Entry context is fixed for this document. A referrer alone can mean a new tab.
const subscribe = () => () => {};
function cameFromGiftSite() {
  const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
  return Boolean(navigation?.canGoBack && document.referrer.startsWith(location.origin + "/"));
}

export function GiftBackLink() {
  const back = useSyncExternalStore(subscribe, cameFromGiftSite, () => false);
  return back
    ? <button type="button" className="back-link" onClick={() => history.back()}>← Back</button>
    : <a className="back-link" href="/">Browse all gifts</a>;
}
