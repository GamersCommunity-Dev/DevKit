import { InjectionToken } from "@angular/core";
import { LinkLabels } from "./link-labels.model";

export const DEFAULT_LINK_LABELS: LinkLabels = {
    share: "Share",
    copyLink: "Copy the link",
    linkCopied: "Link copied",
    copyImage: "Copy the image",
    imageCopied: "Image copied",
    imageSaved: "Image downloaded",
    copyFailed: "Could not copy",
    removeCard: "Send the link without its card",
};

/** Texts of the share button and of the cards. The shell provides its translations, for the games too. */
export const LINK_LABELS = new InjectionToken<LinkLabels>("LINK_LABELS", {
    factory: (): LinkLabels => DEFAULT_LINK_LABELS,
});
