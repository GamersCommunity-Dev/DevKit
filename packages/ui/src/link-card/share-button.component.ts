import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    input,
    LOCALE_ID,
    resource,
    signal,
    viewChild,
} from "@angular/core";
import { LinkCard } from "./link-card.model";
import { LinkCardComponent } from "./link-card.component";
import { drawLinkCard } from "./link-card-image";
import { LINK_CARD_SOURCE } from "./link-card-source";
import { LINK_LABELS } from "./link-labels.token";

const DONE_MS = 2_500;
const MARGIN_PX = 8;
const PANEL_WIDTH_PX = 400;
/** Room the open panel needs under the button. */
const PANEL_HEIGHT_PX = 240;

let nextId = 0;

type ShareResult = "linkCopied" | "imageCopied" | "imageSaved" | "copyFailed";

/**
 * Icon that opens a preview of the card of a page, with its link and its image to copy. It only copies: nothing is
 * posted anywhere from here.
 */
@Component({
    selector: "gc-share-button",
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LinkCardComponent],
    templateUrl: "./share-button.component.html",
    styleUrl: "./share-button.component.scss",
    host: { "(window:scroll)": "followButton()", "(window:resize)": "followButton()" },
})
export class ShareButtonComponent {
    /** Page to share, as a path inside the app. */
    public readonly path = input.required<string>();

    protected readonly labels = inject(LINK_LABELS);
    protected readonly id = `gc-share-${nextId++}`;
    protected readonly linkIcon =
        "M10 13.5a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10.5a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5";
    protected readonly imageIcon = "M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4M9 9.5h.01";
    protected readonly open = signal(false);
    protected readonly result = signal<ShareResult | null>(null);
    protected readonly busy = signal(false);
    protected readonly place = signal<Record<string, string>>({});

    protected readonly card = resource({
        params: () => (this.open() && this.source ? this.path() : undefined),
        loader: ({ params }) => this.source!.resolve(params).catch(() => null),
    });

    protected readonly hasCard = computed(
        () => this.source !== null && !(this.card.hasValue() && this.card.value() === null),
    );

    private readonly source = inject(LINK_CARD_SOURCE, { optional: true });
    private readonly locale = inject(LOCALE_ID);
    private readonly trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");
    private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
    private timer: ReturnType<typeof setTimeout> | undefined;

    public constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    }

    /** The browser shows and hides the panel: above everything, and closed by a click outside or by Escape. */
    protected onToggle(event: Event): void {
        const opening = (event as ToggleEvent).newState === "open";
        if (opening) {
            this.result.set(null);
            this.place.set(this.placeNearButton());
        }
        this.open.set(opening);
    }

    /** The panel would float away from a button that moved. */
    protected followButton(): void {
        if (this.open() && this.placeNearButton()["top"] !== this.place()["top"]) {
            this.panel().nativeElement.hidePopover();
        }
    }

    protected async copyLink(): Promise<void> {
        try {
            // Without the language: the site sends each reader to their own.
            await navigator.clipboard.writeText(`${location.origin}${this.path()}`);
            this.tell("linkCopied");
        } catch {
            this.tell("copyFailed");
        }
    }

    protected async copyImage(card: LinkCard): Promise<void> {
        this.busy.set(true);
        const image = drawLinkCard(card, this.locale);
        try {
            if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
                this.download(await image);
                this.tell("imageSaved");
                return;
            }
            // Safari only accepts the promise itself, given within the click.
            await navigator.clipboard.write([new ClipboardItem({ "image/png": image })]);
            this.tell("imageCopied");
        } catch {
            this.tell("copyFailed");
        } finally {
            this.busy.set(false);
        }
    }

    private tell(result: ShareResult): void {
        clearTimeout(this.timer);
        this.result.set(result);
        this.timer = setTimeout(() => this.result.set(null), DONE_MS);
    }

    private download(image: Blob): void {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(image);
        link.download = "card.png";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
    }

    private placeNearButton(): Record<string, string> {
        const button = this.trigger().nativeElement.getBoundingClientRect();
        const width = Math.min(PANEL_WIDTH_PX, document.documentElement.clientWidth - 2 * MARGIN_PX);
        const right = document.documentElement.clientWidth - MARGIN_PX - width;
        const left = Math.max(MARGIN_PX, Math.min(button.right - width, right));
        const below = innerHeight - button.bottom >= PANEL_HEIGHT_PX || button.top < PANEL_HEIGHT_PX;

        return {
            left: `${left}px`,
            width: `${width}px`,
            top: below ? `${button.bottom + MARGIN_PX}px` : "auto",
            bottom: below ? "auto" : `${innerHeight - button.top + MARGIN_PX}px`,
        };
    }
}
