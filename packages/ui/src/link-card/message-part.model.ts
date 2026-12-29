/** Piece of a chat message: text, or a link to a page of the site. */
export interface MessagePart {
    text: string;
    /** Path inside the app, without the language. */
    path?: string;
    /** The author asked for no card. */
    plain?: boolean;
}
