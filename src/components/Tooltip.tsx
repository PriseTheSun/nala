import * as Primitive from "@radix-ui/react-tooltip";
import type { ReactElement } from "react";

export const TooltipProvider = Primitive.Provider;

export function Tooltip({
  children,
  content,
  side = "top",
}: {
  children: ReactElement;
  content?: string;
  side?: "top" | "right" | "bottom" | "left";
}) {
  if (!content) return children;
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          className="action-tooltip"
          side={side}
          sideOffset={7}
          collisionPadding={12}
        >
          {content}
          <Primitive.Arrow
            className="action-tooltip-arrow"
            width={9}
            height={5}
          />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
