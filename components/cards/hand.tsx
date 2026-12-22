import { handOf, legalCardMoves, type CardState, type GameState, type Player } from "@/lib/game/rules";
import { CardBack, CardFace } from "./card-face";
import { CARD_INFO } from "./card-info";
import type { CardPlay } from "./use-card-play";

/** A player's cards, and how many the opponent holds. */
export function Hand({
  game, cards, player, title, opponent, canPlay, play,
}: {
  game: GameState;
  cards: CardState;
  /** Whose cards to show. */
  player: Player;
  title: string;
  opponent: string;
  canPlay: boolean;
  play: CardPlay;
}) {
  const hand = handOf(cards, player);
  const theirs = handOf(cards, -player as Player).length;
  const left = cards.deck.length - cards.dealt.length;
  const middle = (hand.length - 1) / 2;

  return (
    <section aria-label={title} className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="truncate font-display text-lg font-bold">{title}</h2>
        <p className="flex min-w-0 items-center gap-2 text-sm text-muted">
          <span className="truncate">{opponent}</span>
          <span className="sr-only">holds {theirs} cards</span>
          <span aria-hidden className="flex shrink-0 -space-x-2">
            {Array.from({ length: theirs }, (_, i) => (
              <span key={i} className="w-5"><CardBack /></span>
            ))}
            {theirs === 0 && "no cards"}
          </span>
        </p>
      </div>

      {hand.length > 0 && (
        // Each card takes less room as the hand grows, so they overlap.
        <ul className="flex justify-center px-2 pt-4 pb-1">
          {hand.map((slot, i) => {
            const card = cards.deck[slot];
            const picked = play.slot === slot;
            const usable = card !== null && canPlay && legalCardMoves(game, card).length > 0;
            const tilt = i - middle;
            return (
              <li
                key={`${player}-${slot}`}
                className="card-deal max-w-26 min-w-0 flex-1 last:min-w-24"
                style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
              >
                <button
                  type="button"
                  disabled={!usable}
                  aria-pressed={picked}
                  aria-label={card ? `${CARD_INFO[card].name}. ${CARD_INFO[card].text}` : "New card"}
                  onClick={() => play.select(slot)}
                  style={{
                    transform: picked
                      ? "translateY(-1rem) scale(1.08)"
                      : `translateY(${Math.abs(tilt) * 0.2}rem) rotate(${tilt * 3}deg)`,
                  }}
                  className={`power-card relative block w-24 rounded-[9%/6.5%] transition-transform duration-200 enabled:cursor-pointer ${
                    picked ? "z-10 outline-3 outline-offset-2 outline-fg" : "enabled:hover:z-10"
                  }`}
                >
                  {card ? <CardFace card={card} /> : <CardBack />}
                  {!usable && (
                    <span className="absolute inset-0 rounded-[9%/6.5%] bg-page/55" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="min-h-24 text-sm">
        {play.card ? (
          <div className="grid gap-3">
            <p>{CARD_INFO[play.card].text}</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={CARD_INFO[play.card].aim !== "" && play.aim === null}
                onClick={() => play.play(play.aim ?? 0)}
                className="h-11 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85 disabled:cursor-default disabled:opacity-45"
              >
                Play card
              </button>
              <button
                type="button"
                onClick={play.cancel}
                className="h-11 cursor-pointer rounded-lg border border-line bg-panel font-medium transition-colors hover:border-muted"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-muted">
            {cards.used && canPlay
              ? "Card played. Now place your mark."
              : "Play one card per turn, before your mark."}{" "}
            {left > 0
              ? `You draw a card when your opponent wins a small board (${left} left).`
              : "The deck is empty."}
          </p>
        )}
      </div>
    </section>
  );
}
