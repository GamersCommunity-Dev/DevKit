import { EnvironmentProviders, Provider } from "@angular/core";
import { GameLinkCardMatch } from "./game-link-card-match.model";

/**
 * What a game exports as `linkCards` from its exposed module `./LinkCards`, so that the shell can show its pages
 * as cards without knowing them. Nobody has to open the game first.
 */
export interface GameLinkCards {
    providers: (Provider | EnvironmentProviders)[];
    /**
     * @param path Path inside the game: `/guilds/42`.
     * @returns null for a page without data of its own; the shell then shows the name of the game.
     */
    match(path: string): GameLinkCardMatch | null;
}
