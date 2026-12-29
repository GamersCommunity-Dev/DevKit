/** What the front adds to the card its server describes. */
export interface PageCardLook {
    /** Shape of the picture, `circle` unless told otherwise. */
    shape?: "circle" | "rounded" | "plain";
    /** Pictures of the counts, by icon name. A count without picture shows its label. */
    icons?: Record<string, string>;
}
