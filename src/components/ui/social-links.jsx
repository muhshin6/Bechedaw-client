// From Uiverse.io by david-mohseni - https://uiverse.io/david-mohseni/brave-shrimp-86
// MIT License, Copyright (c) david-mohseni (David Mohseni)

import { isValidElement } from "react";
import "./social-links.css";

const renderIcon = (icon) => {
  if (isValidElement(icon)) return icon;
  if (
    typeof icon === "function" ||
    (icon && typeof icon === "object" && "$$typeof" in icon)
  ) {
    const Component = icon;
    return <Component />;
  }
  return icon;
};

/**
 * Data-driven social icon links using the Uiverse hover/tooltip style.
 * Each item accepts { label, href, icon, hoverColor }, where `icon` can be
 * any React component (including forwardRef icons) or JSX node, so any icon
 * set or social network works.
 */
export function SocialLinks({ items = [], className = "" }) {
  return (
    <ul className={`uiverse-social-wrapper ${className}`}>
      {items.map(({ label, href, icon: Icon, hoverColor }) => (
        <li key={label}>
          <a
            href={href}
            aria-label={label}
            target={href?.startsWith("http") ? "_blank" : undefined}
            rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
            className="uiverse-social-item"
            style={hoverColor ? { "--social-hover-color": hoverColor } : undefined}
          >
            <span className="uiverse-social-tooltip" aria-hidden="true">
              {label}
            </span>
            {renderIcon(Icon)}
          </a>
        </li>
      ))}
    </ul>
  );
}
