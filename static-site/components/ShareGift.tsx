"use client";

import { useState } from "react";
import { shortProductName } from "../lib/product-presentation";
import { siteIdentity } from "../lib/site-identity";
import { Icon } from "./Icon";

type Gift = { slug: string; title: string };
type Result = "copied" | { manualUrl: string } | null;

export async function shareGift(
  gift: Gift,
  device: Pick<Navigator, "share" | "clipboard"> = navigator,
): Promise<Result> {
  // Share the displayed gift, even on Surprise Me. Never forward the sender's URL.
  const url = `${siteIdentity.origin}/gifts/${gift.slug}?utm_source=gift_share&utm_medium=referral`;
  const name = shortProductName(gift.title);
  if (device.share) {
    try {
      await device.share({ title: name, text: name, url });
      return null;
    } catch (error) {
      if ((error as { name?: string } | null)?.name === "AbortError") return null;
    }
  }
  try {
    await device.clipboard.writeText(url);
    return "copied";
  } catch {
    return { manualUrl: url };
  }
}

export function ShareGift({ gift }: { gift: Gift }) {
  const [result, setResult] = useState<Result>(null);

  async function onShare() {
    setResult(null);
    setResult(await shareGift(gift));
  }

  return (
    <div className="gift-share">
      <button type="button" className="text-action" onClick={onShare}>
        <Icon name="share" /> Share gift
      </button>
      <span role="status" className="quiet">
        {result === "copied" ? "Link copied" : result && "Copy the link below"}
      </span>
      {result && result !== "copied" && (
        <input
          aria-label="Gift link"
          readOnly
          value={result.manualUrl}
          onFocus={event => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
