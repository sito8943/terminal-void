import type { RichLine } from "@/shared/lib/utils";

export interface RichTextProps {
  line: RichLine;
  /** Characters to show (typewriter); all by default. */
  length?: number;
}
