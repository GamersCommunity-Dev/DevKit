import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    resource,
    signal,
} from "@angular/core";
import { LinkCardComponent } from "./link-card.component";
import { LINK_CARD_SOURCE } from "./link-card-source";
import { LINK_LABELS } from "./link-labels.token";
import { cardPart, splitMessage, withPlainLinks } from "./message-links.util";

/**
 * Goes around the input of a chat. Shows the card a link will become before the message is sent, with a cross to
 * send the link alone.
 */
@Component({
    selector: "gc-link-composer",
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LinkCardComponent],
    templateUrl: "./link-composer.component.html",
    styleUrl: "./link-composer.component.scss",
    host: { "(input)": "onInput($event)" },
})
export class LinkComposerComponent {
    /** Text the chat puts in its input by itself, e.g. a refused message. */
    public readonly text = input("");

    /** The preview came or went, which moved the messages above. */
    public readonly resized = output<void>();

    protected readonly labels = inject(LINK_LABELS);

    protected readonly card = resource({
        params: () => this.path() ?? undefined,
        loader: ({ params }) => this.source!.resolve(params).catch(() => null),
    });

    protected readonly shown = computed(
        () => this.path() !== null && !(this.card.hasValue() && this.card.value() === null),
    );

    private readonly typed = linkedSignal(() => this.text());
    private readonly dismissed = signal<string | null>(null);
    private readonly path = computed(() => {
        const path = this.source ? cardPart(splitMessage(this.typed()))?.path : undefined;
        return path === undefined || path === this.dismissed() ? null : path;
    });
    private readonly source = inject(LINK_CARD_SOURCE, { optional: true });

    public constructor() {
        let shown = false;
        afterRenderEffect(() => {
            if (this.shown() !== shown) {
                shown = this.shown();
                this.resized.emit();
            }
        });
    }

    /** Message to send, given what the input held. The composer is then ready for the next one. */
    public take(message: string): string {
        const path = cardPart(splitMessage(message))?.path;
        const plain = path !== undefined && path === this.dismissed();
        this.typed.set("");
        this.dismissed.set(null);
        return plain ? withPlainLinks(message) : message;
    }

    protected onInput(event: Event): void {
        this.typed.set((event.target as HTMLInputElement).value ?? "");
    }

    protected dismiss(): void {
        this.dismissed.set(this.path());
    }
}
