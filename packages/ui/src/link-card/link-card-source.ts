import { InjectionToken } from "@angular/core";
import { LinkCard } from "./link-card.model";

/** Finds the card of a page of the site. */
export interface LinkCardSource {
    /**
     * @param path Path inside the app, without the language: `/any-game/guilds/42`.
     * @returns null when the page has no card: its link stays a link.
     */
    resolve(path: string): Promise<LinkCard | null>;
}

/**
 * Provided by the shell, for its own chats and for those of the games. It lives in gc-ui because the token must be
 * the same object on both sides. Without it, links to the site stay links.
 */
export const LINK_CARD_SOURCE = new InjectionToken<LinkCardSource>("LINK_CARD_SOURCE");
