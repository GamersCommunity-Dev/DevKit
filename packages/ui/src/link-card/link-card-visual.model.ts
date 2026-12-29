import { LinkCardLayer } from "./link-card-layer.model";

/**
 * Picture of a card. Described as data rather than as a component, so that the same card can be drawn on the page
 * and in the image a player copies.
 */
export type LinkCardVisual =
    | { kind: "image"; url: string; shape?: "circle" | "rounded" | "plain" }
    | { kind: "layers"; layers: LinkCardLayer[] }
    | { kind: "date"; date: Date; color?: string }
    | { kind: "icon"; icon: "page" | "lock" | "missing" };
