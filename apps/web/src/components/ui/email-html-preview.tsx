"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

type EmailHtmlPreviewProps = {
  title: string;
  html: string;
  className?: string;
  /** Scrollport max height when content is taller than the viewport. */
  maxHeight?: string;
};

/**
 * Full email HTML preview: sizes to document, scrolls when space is tight.
 */
export function EmailHtmlPreview({
  title,
  html,
  className = "",
  maxHeight = "min(70vh, 42rem)",
}: EmailHtmlPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const syncSize = useCallback(() => {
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
      root.offsetWidth,
      body.offsetWidth,
      280,
    );
    const height = Math.max(
      root.scrollHeight,
      body.scrollHeight,
      root.offsetHeight,
      body.offsetHeight,
      120,
    );
    iframe.style.width = `${width}px`;
    iframe.style.height = `${height}px`;
  }, []);

  useLayoutEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) {
      return;
    }
    const onLoad = () => syncSize();
    iframe.addEventListener("load", onLoad);
    return () => iframe.removeEventListener("load", onLoad);
  }, [html, syncSize]);

  return (
    <div
      className={`overflow-auto overscroll-contain rounded-lg border border-line bg-white ${className}`}
      style={{ maxHeight }}
    >
      <iframe
        ref={iframeRef}
        title={title}
        srcDoc={html}
        scrolling="no"
        className="block max-w-none border-0"
      />
    </div>
  );
}
