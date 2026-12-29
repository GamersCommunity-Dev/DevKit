import { InjectionToken, Signal } from "@angular/core";

/**
 * Public id of the account signed in on the host: null for a visitor, undefined while the host does not know yet.
 *
 * The Platform shell provides it, so that a game follows a sign-in or a sign-out without reloading the page.
 * It lives in gc-ui because the token must be the same object on both sides, and gc-ui is the only package of
 * the kit shared by the federation. A game running alone has none.
 */
export const HOST_ACCOUNT = new InjectionToken<Signal<string | null | undefined>>("HOST_ACCOUNT");
