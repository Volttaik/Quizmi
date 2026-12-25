"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function loadPdfjs(): Promise<any> {
  const lib: any = await import(/* webpackIgnore: true */ PDFJS_BASE + "/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + "/pdf.worker.min.mjs";
  return lib;
}

/**
 * Opens a PDF with pdf.js and renders pages on demand to images, so the
 * reader can flip between them like paper. Rendered pages are cached.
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
    };
  }, [src]);

  const ensure = useCallback(async (n: number, height: number) => {
    const doc = docRef.current;
    if (!doc || n < 1 || n > doc.numPages || height <= 0) return;
    if (Math.abs(heightRef.current - height) > height * 0.25) {
      cache.current.clear();
      heightRef.current = height;
    }
    if (cache.current.has(n) || pending.current.has(n)) return;
    pending.current.add(n);
    try {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const scale = (height * Math.min(window.devicePixelRatio || 1, 2)) / base.height;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#fffdf6";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      cache.current.set(n, canvas.toDataURL("image/jpeg", 0.86));
      setVersion((v) => v + 1);
    } catch (e) {
      console.error(e);
    } finally {
      pending.current.delete(n);
    }
  }, []);

  const get = useCallback((n: number) => cache.current.get(n), []);

  return { numPages, ratio, error, ensure, get };
}
