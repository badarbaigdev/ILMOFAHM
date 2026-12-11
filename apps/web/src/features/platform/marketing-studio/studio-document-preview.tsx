"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";

import { printHtmlDocument } from "@/features/platform/marketing-studio/branded-layout";

type StudioDocumentPreviewProps = {
  title: string;
  html: string;
  printLabel?: string;
  /** Scale preview to fit without an inner scrollbar. */
  fitWithoutScroll?: boolean;
  /** Max height of the preview viewport (px). */
  maxPreviewHeight?: number;
  /** Fixed aspect ratio wrapper (e.g. business card). */
  aspectRatio?: number;
};

const DEFAULT_MAX_HEIGHT = 720;

export function StudioDocumentPreview({
  title,
  html,
  printLabel = "Print",
  fitWithoutScroll = true,
  maxPreviewHeight = DEFAULT_MAX_HEIGHT,
  aspectRatio,
}: StudioDocumentPreviewProps) {
  const iframeTitleId = useId();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [contentSize, setContentSize] = useState({ width: 560, height: 400 });

  const measureIframe = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!iframe || !doc) {
      return;
    }

    const root = doc.documentElement;
    const body = doc.body;
    const width = Math.max(
      root.scrollWidth,
      body.scrollWidth,
      root.clientWidth,
    );
    const height = Math.max(
      root.scrollHeight,
      body.scrollHeight,
      root.clientHeight,
    );
    setContentSize({
      width: width || 560,
      height: height || 400,
    });

    if (!fitWithoutScroll) {
      setScale(1);
      iframe.style.height = `${height}px`;
      return;
    }

    const viewportWidth = viewportRef.current?.clientWidth ?? width;
    const scaleW = viewportWidth / width;
    const scaleH = maxPreviewHeight / height;
    const nextScale = Math.min(1, scaleW, scaleH);
    setScale(nextScale);
    iframe.style.height = `${height}px`;
    iframe.style.width = `${width}px`;
  }, [fitWithoutScroll, maxPreviewHeight]);

  useLayoutEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) {
      return;
    }
    const onLoad = () => {
      measureIframe();
    };
    iframe.addEventListener("load", onLoad);
    return () => iframe.removeEventListener("load", onLoad);
  }, [html, measureIframe]);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(() => measureIframe());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureIframe]);

  const viewportHeight = aspectRatio
    ? Math.min(
        maxPreviewHeight,
        (viewportRef.current?.clientWidth ?? 400) / aspectRatio,
      )
    : Math.min(maxPreviewHeight, contentSize.height * scale + 16);

  return (
    <section
      className="flex flex-col rounded-xl border border-line bg-paper-elevated p-4"
      aria-labelledby={iframeTitleId}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={iframeTitleId} className="text-sm font-semibold text-ink">
          {title}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:bg-paper"
            onClick={() => {
              const frame = iframeRef.current;
              frame?.contentWindow?.focus();
              frame?.contentWindow?.print();
            }}
          >
            Print from preview
          </button>
          <button
            type="button"
            className="rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white hover:bg-ink-soft"
            onClick={() => printHtmlDocument(html, title)}
          >
            {printLabel}
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">
        {fitWithoutScroll
          ? "Preview is scaled to fit—no scroll inside the template. Use print for full size."
          : "Adjust settings on the left, then print."}
      </p>
      <div
        ref={viewportRef}
        className="mt-3 flex items-start justify-center overflow-hidden rounded-lg border border-line bg-[#eef3f8] p-3"
        style={{
          height: aspectRatio ? viewportHeight : undefined,
          maxHeight: maxPreviewHeight,
          minHeight: aspectRatio ? undefined : 200,
        }}
      >
        <div
          style={{
            transform: fitWithoutScroll ? `scale(${scale})` : undefined,
            transformOrigin: "top center",
            width: fitWithoutScroll ? contentSize.width * scale : "100%",
            height: fitWithoutScroll ? contentSize.height * scale : undefined,
          }}
        >
          <iframe
            ref={iframeRef}
            title={title}
            srcDoc={html}
            scrolling="no"
            className="block rounded-md border-0 bg-white shadow-sm"
            style={{
              width: contentSize.width,
              height: contentSize.height,
              overflow: "hidden",
            }}
          />
        </div>
      </div>
    </section>
  );
}
