/** One picture of a crest made of several, from the back to the front. Positions are ratios of the whole crest. */
export interface LinkCardLayer {
    url: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Multiplied with a grey artwork, within its own transparency. */
    color?: string;
    /** Lifts an artwork that never reaches white. 1 leaves it as it is, 2 is the most. */
    brightness?: number;
}
