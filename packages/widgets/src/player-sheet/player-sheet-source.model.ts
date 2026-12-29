/** What the sheet on screen was read for: another player or another account makes it obsolete. */
export interface PlayerSheetSource<TSheet> {
    publicId: string;
    account: string | null | undefined;
    sheet?: TSheet;
}
