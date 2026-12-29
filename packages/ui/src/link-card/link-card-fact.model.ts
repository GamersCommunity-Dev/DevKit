/** A fact shown with a small picture, such as the players signed up for a role. */
export interface LinkCardFact {
    text: string;
    /** Square picture before the text. It may be a `data:` address. */
    iconUrl: string;
    /** What the picture means, for those who do not see it. */
    label: string;
}
