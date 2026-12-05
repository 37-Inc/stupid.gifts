"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CatalogCard } from "../lib/card-shard";
import { fetchCardShard } from "../lib/card-shard";
import { ProductCard } from "./ProductCard";
import { captureRenderedLists } from "../lib/analytics";
import { catalogDeadline } from "../../lib/catalog/display";

export function CatalogFeed({
  initial,
  next,
  page,
  catalogRevision,
  version,
}: {
  initial: CatalogCard[];
  next: string | null;
  page?: number;
  catalogRevision: string;
  version: string;
}) {
  const [state, setState] = useState({
    products: initial,
    next,
    number: page ?? 1,
    status: "ready" as "ready" | "loading" | "unavailable",
  });
  const pending = useRef<AbortController | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => captureRenderedLists(), [state.products]);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!state.products.length) return;
    const deadline = Math.min(
      ...state.products.map((p) => catalogDeadline(p.eligibleUntil)),
    );
    if (!Number.isFinite(deadline)) return;
    const timer = window.setTimeout(
      () => {
        if (
          state.products.some((p) => catalogDeadline(p.eligibleUntil) <= Date.now())
        ) {
          pending.current?.abort();
          pending.current = null;
          setState(current => ({ ...current, products: [], next: null, status: "unavailable" }));
        } else
          setState((current) => ({
            ...current,
            products: [...current.products],
          }));
      },
      Math.max(0, Math.min(2_147_483_647, deadline - Date.now())),
    );
    return () => window.clearTimeout(timer);
  }, [state.products]);

  const more = useCallback(async () => {
    if (!state.next || pending.current) return;
    const abort = new AbortController();
    pending.current = abort;
    setState((current) => ({ ...current, status: "loading" }));
    try {
      const data = await fetchCardShard(
        state.next,
        { catalogRevision, version, kind: "feed" },
        abort.signal,
      );
      if (abort.signal.aborted) return;
      const seen = new Set(state.products.map((p) => p.id));
      if (
        state.products.some((p) => catalogDeadline(p.eligibleUntil) <= Date.now()) ||
        data.products.some((p) => seen.has(p.id)) ||
        data.next === state.next
      )
        throw new Error("Catalog shard unavailable");
      setState({
        products: [...state.products, ...data.products],
        next: data.next,
        number: state.number + 1,
        status: "ready",
      });
    } catch {
      if (!abort.signal.aborted)
        setState((current) => ({ ...current, status: "unavailable" }));
    } finally {
      if (pending.current === abort) pending.current = null;
    }
  }, [state, catalogRevision, version]);

  // One automatic batch, only on the homepage. Leave the footer within reach.
  useEffect(() => {
    if (page !== 1 || state.number !== 1 || state.status !== "ready" ||
        !link.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void more();
    }, { rootMargin: "240px" });
    observer.observe(link.current);
    return () => observer.disconnect();
  }, [page, state.number, state.status, more]);
  if (!initial.length && !next) return null;
  return (
    <section
      className="browse-feed section-block"
      aria-labelledby="browse-heading"
    >
      <h2 id="browse-heading" className="sr-only">Gifts</h2>
      {state.products.length > 0 && (
        <div className="catalog-grid">
          {state.products.map((product, index) => (
            <ProductCard key={product.id} product={product} eager={index < 3} context="home_browse" />
          ))}
        </div>
      )}
      <div role="status" aria-live="polite">
        {state.status === "unavailable" && (
          <p className="search-status">
            More gifts couldn’t load.{" "}
            {page && state.next ? "Continue on the next page." : <a href="/">Try again</a>}
          </p>
        )}
        {state.status === "loading" && (
          <p className="quiet">Loading gifts…</p>
        )}
      </div>
      {page && state.next ? (
        <a ref={link} className="button" rel="next" href={`/page/${state.number + 1}`}
          onClick={event => {
            if (state.status === "unavailable" || event.defaultPrevented || event.button !== 0 ||
                event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            void more();
          }}>
          {state.status === "unavailable" ? "Next page" : "Load more"}
        </a>
      ) : state.next && (
        <button
          type="button"
          className="button"
          disabled={state.status === "loading"}
          onClick={more}
        >
          Load more
        </button>
      )}
    </section>
  );
}
