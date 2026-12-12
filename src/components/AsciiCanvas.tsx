import { useEffect, useRef, type MutableRefObject } from "react";
import { render, type Drawable, type Options } from "../lib/convert";

interface Props {
  getSource: () => Drawable | null;
  options: Options;
  live: boolean;
  textRef: MutableRefObject<string>;
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
}

export default function AsciiCanvas({ getSource, options, live, textRef, canvasRef }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const opts = useRef(options);
  opts.current = options;

  useEffect(() => {
    canvasRef.current = canvas.current;
    let raf = 0;
    const tick = () => {
      const el = getSource(), c = canvas.current;
      if (el && c) textRef.current = render(el, c, opts.current);
      if (live) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [getSource, live, options, textRef, canvasRef]);

  return <canvas ref={canvas} className="out" />;
}
