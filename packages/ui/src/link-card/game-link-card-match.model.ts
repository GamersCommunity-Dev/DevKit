import { LinkCard } from "./link-card.model";

/** Card of one page, before its data is read. */
export interface GameLinkCardMatch {
    type: string;
    /** Runs in an injection context holding the providers of {@link GameLinkCards}. */
    load(): Promise<Omit<LinkCard, "type" | "game">>;
}
