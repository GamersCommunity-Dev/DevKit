import { LinkCardFact } from "./link-card-fact.model";
import { LinkCardGame } from "./link-card-game.model";
import { LinkCardText } from "./link-card-text.model";
import { LinkCardVisual } from "./link-card-visual.model";

/** What a chat shows in place of a link to a page of the site. */
export interface LinkCard {
    /** Kind of page, e.g. "Guild". */
    type: string;
    /** Added by the shell to the pages of a game. */
    game?: LinkCardGame;
    title: string;
    /** Muted end of the title that is never cut, e.g. "#4412". */
    suffix?: string;
    /** Color of the title. */
    accent?: string;
    visual: LinkCardVisual;
    /** Plain, or in parts that keep their style: see `richHtmlToParts`. */
    line?: string | LinkCardText[];
    /** Short facts, the most telling first: those that do not fit are cut. */
    facts?: (string | LinkCardFact)[];
    /** `locked`: the reader may not see the page. `missing`: it is gone, so the card opens nothing. */
    state?: "open" | "locked" | "missing";
}
