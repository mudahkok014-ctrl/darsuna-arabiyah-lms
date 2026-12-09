import type { HTMLAttributes, ReactNode } from "react";

type ArabicTag = "span" | "p" | "div" | "h1" | "h2" | "h3" | "blockquote";
type ArabicSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";

const SIZE_CLASSES: Record<ArabicSize, string> = {
  sm: "text-base leading-[1.9]",
  md: "text-lg leading-[1.95]",
  lg: "text-xl leading-[2]",
  xl: "text-2xl leading-[2]",
  "2xl": "text-3xl sm:text-4xl leading-[1.85]",
  "3xl": "text-4xl sm:text-5xl leading-[1.75]",
};

export interface ArabicTextProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  as?: ArabicTag;
  size?: ArabicSize;
}

/**
 * Komponen tipografi khusus teks Arab (RTL) dengan isolasi bidi dan line-height lega agar harakat terbaca jelas.
 */
export function ArabicText({
  children,
  as: Component = "span",
  size = "md",
  className = "",
  dir = "rtl",
  lang = "ar",
  ...rest
}: ArabicTextProps) {
  const classes = [
    "font-['Amiri','Scheherazade_New','Noto_Naskh_Arabic','Traditional_Arabic','Geeza_Pro',serif]",
    "[unicode-bidi:isolate]",
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Component dir={dir} lang={lang} className={classes} {...rest}>
      {children}
    </Component>
  );
}

export default ArabicText;
