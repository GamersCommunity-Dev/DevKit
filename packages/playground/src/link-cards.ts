import {
    createEnvironmentInjector,
    EnvironmentInjector,
    FactoryProvider,
    inject,
    runInInjectionContext,
} from "@angular/core";
import { GameLinkCards, LINK_CARD_SOURCE, LinkCard, LinkCardSource } from "@gamerscommunity-dev/gc-ui";

/**
 * The cards of the game itself, for a remote running standalone. Only the shell knows the pages of the whole site: do
 * NOT provide this from federated routes.
 */
export function providePlaygroundLinkCards(game: {
    title: string;
    /** Path of the game, such as `/any-game`. */
    url: string;
    cards: GameLinkCards;
}): FactoryProvider {
    return {
        provide: LINK_CARD_SOURCE,
        useFactory: (): LinkCardSource => {
            const injector = createEnvironmentInjector(game.cards.providers, inject(EnvironmentInjector));
            return {
                resolve: async (path): Promise<LinkCard | null> => {
                    const match = path.startsWith(`${game.url}/`)
                        ? game.cards.match(path.slice(game.url.length))
                        : null;
                    return (
                        match && {
                            type: match.type,
                            game: { title: game.title, iconUrl: "" },
                            ...(await runInInjectionContext(injector, () => match.load())),
                        }
                    );
                },
            };
        },
    };
}
