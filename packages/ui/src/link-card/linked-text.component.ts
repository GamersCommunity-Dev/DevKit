import { Location } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, input, output, resource } from "@angular/core";
import { Router } from "@angular/router";
import { LinkCardComponent } from "./link-card.component";
import { LINK_CARD_SOURCE } from "./link-card-source";
import { cardPart, splitMessage, withoutCard } from "./message-links.util";

/**
 * Body of a chat message. The first link to a page of the site becomes a card, the next ones are clickable.
 * The text takes the style of the chat around it.
 */
@Component({
    selector: "gc-linked-text",
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LinkCardComponent],
    templateUrl: "./linked-text.component.html",
    styleUrl: "./linked-text.component.scss",
})
export class LinkedTextComponent {
    public readonly text = input.required<string>();

    /** The visitor left for a page of the site in this tab. */
    public readonly opened = output<void>();

    protected readonly card = resource({
        params: () => this.cardPart()?.path,
        loader: ({ params }) => this.source!.resolve(params).catch(() => null),
    });

    /** Null once we know that the link has no card. */
    protected readonly cardPath = computed(() =>
        this.card.hasValue() && this.card.value() === null ? null : (this.cardPart()?.path ?? null),
    );

    protected readonly shownParts = computed(() => {
        const card = this.cardPart();
        return card && this.cardPath() !== null ? withoutCard(this.parts(), card) : this.parts();
    });

    private readonly parts = computed(() => splitMessage(this.text()));
    private readonly cardPart = computed(() => (this.source ? cardPart(this.parts()) : null));
    private readonly source = inject(LINK_CARD_SOURCE, { optional: true });
    private readonly router = inject(Router);
    private readonly location = inject(Location);

    protected href(path: string): string {
        return this.location.prepareExternalUrl(path);
    }

    protected open(event: MouseEvent, path: string): void {
        // A chat bubble has a click of its own.
        event.stopPropagation();
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }
        event.preventDefault();
        void this.router.navigateByUrl(path);
        this.opened.emit();
    }
}
