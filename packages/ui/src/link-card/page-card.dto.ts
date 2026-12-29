/** Text by language code: `en` is always there. */
export type LocalizedTextDto = Record<string, string>;

/** `GameLinkCard` of GamersCommunity.Core, as `LinkCards.Get` answers it. */
export interface PageCardDto {
    kind: LocalizedTextDto;
    title: string;
    /** Title that is a sentence, in place of `title`. */
    localizedTitle?: LocalizedTextDto;
    suffix?: string;
    accent?: string;
    imageUrl?: string;
    line?: LocalizedTextDto;
    /** Same line with its style. */
    lineHtml?: string;
    /** `at` is in UTC. */
    date?: { at: string; color?: string };
    counts?: { icon: string; label: LocalizedTextDto; text: string }[];
    facts: LocalizedTextDto[];
}
