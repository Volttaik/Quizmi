"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build";

/* eslint-disable @typescript-eslint/no-explicit-any */
let pdfjsPromise: Promise<any> | null = null;
export function loadPdfjs(): Promise<any> {
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* webpackIgnore: true */ PDFJS_BASE + "/pdf.min.mjs").then((lib: any) => {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + "/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfjsPromise;
}

/** Largest canvas we draw, in pixels — keeps phones from running out of memory. */
const MAX_PIXELS = 4096 * 4096;

/**
 * How many canvas pixels to draw per CSS pixel. We supersample well beyond
 * the screen's own density so text stays razor sharp, even when zoomed.
 */
function renderDensity() {
  const dpr = window.devicePixelRatio || 1;
  return Math.min(4, Math.max(2.5, dpr * 2));
}

/** Draws one PDF page to a lossless PNG and returns an object URL for it. */
export async function renderPageToUrl(page: any, cssHeight: number): Promise<string | null> {
  const base = page.getViewport({ scale: 1 });
  let scale = (cssHeight * renderDensity()) / base.height;
  const pixels = base.width * base.height * scale * scale;
  if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, intent: "print" }).promise;
  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  canvas.width = 0;
  canvas.height = 0;
  return blob ? URL.createObjectURL(blob) : null;
}

/**
 * Opens a PDF with pdf.js and renders pages on demand to high-resolution,
 * lossless images, so the reader can flip between them like paper.
 */
export function usePdfBook(src: string) {
  const docRef = useRef<any>(null);
  const cache = useRef(new Map<number, string>());
  const pending = useRef(new Set<number>());
  const heightRef = useRef(0);
  const [numPages, setNumPages] = useState(0);
  const [ratio, setRatio] = useState(0.707);
  const [error, setError] = useState<string | null>(null);
  const [, setVersion] = useState(0);

  const clearCache = useCallback(() => {
    cache.current.forEach((url) => URL.revokeObjectURL(url));
    cache.current.clear();
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const lib = await loadPdfjs();
        const doc = await lib.getDocument({ url: src }).promise;
        if (!alive) return doc.destroy();
        docRef.current = doc;
        const first = await doc.getPage(1);
        const vp = first.getViewport({ scale: 1 });
        setRatio(vp.width / vp.height);
        setNumPages(doc.numPages);
      } catch (e) {
        console.error(e);
        if (alive) setError("This book could not be opened right now. Please try again.");
      }
    })();
    return () => {
      alive = false;
      docRef.current?.destroy?.();
      docRef.current = null;
      clearCache();
    };
  }, [src, clearCache]);

  const ensure = useCallback(async (n: number, height: number) => {
    const doc = docRef.current;
    if (!doc || n < 1 || n > doc.numPages || height <= 0) return;
    // Re-render when the page grows noticeably, so it never gets upscaled.
    if (height > heightRef.current * 1.1 || height < heightRef.current * 0.5) {
      clearCache();
      heightRef.current = height;
    }
    if (cache.current.has(n) || pending.current.has(n)) return;
    pending.current.add(n);
    try {
      const page = await doc.getPage(n);
      const url = await renderPageToUrl(page, heightRef.current);
      if (url) {
        cache.current.set(n, url);
        setVersion((v) => v + 1);
      }
    } catch (e) {
      console.error(e);
    } finally {
      pending.current.delete(n);
    }
  }, [clearCache]);

  const get = useCallback((n: number) => cache.current.get(n), []);

  return { numPages, ratio, error, ensure, get };
}
