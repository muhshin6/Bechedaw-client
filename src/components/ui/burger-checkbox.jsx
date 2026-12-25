// From Uiverse.io by Cevorob - https://uiverse.io/Cevorob/good-wolverine-51
// MIT License, Copyright (c) Cevorob (Cevorob)

"use client";

import { useId } from "react";

export function BurgerCheckbox({
  checked,
  onCheckedChange,
  className = "",
  "aria-label": ariaLabel = "Toggle menu",
  ...props
}) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      data-burger-toggle=""
      className={`group relative block h-[30px] w-[40px] cursor-pointer bg-transparent ${className}`}
      {...props}
    >
      <input
        id={id}
        type="checkbox"
        aria-label={ariaLabel}
        aria-expanded={checked}
        className="sr-only"
        checked={checked}
        onChange={(event) => onCheckedChange?.(event.target.checked)}
      />
      <span className="absolute top-0 left-0 h-1 w-full origin-left rounded-[9px] bg-foreground opacity-100 transition-all duration-[250ms] ease-in-out group-has-[:checked]:top-0 group-has-[:checked]:left-[5px] group-has-[:checked]:rotate-45" />
      <span className="absolute top-1/2 left-0 h-1 w-full origin-left -translate-y-1/2 rounded-[9px] bg-foreground opacity-100 transition-all duration-[250ms] ease-in-out group-has-[:checked]:w-0 group-has-[:checked]:opacity-0" />
      <span className="absolute top-full left-0 h-1 w-full origin-left -translate-y-full rounded-[9px] bg-foreground opacity-100 transition-all duration-[250ms] ease-in-out group-has-[:checked]:top-[28px] group-has-[:checked]:left-[5px] group-has-[:checked]:translate-y-0 group-has-[:checked]:-rotate-45" />
    </label>
  );
}
