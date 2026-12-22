import "reflect-metadata";
import {
  BaseEntity, Column, CreateDateColumn, Entity, IsNull, Not,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from "typeorm";
import type { Player } from "@/lib/auth";
import type { Card } from "@/lib/game/cards";
import { EMPTY, O, X, isLegal, play, replay, visibleDeck } from "@/lib/game/rules";
import type { MatchState } from "@/lib/online/match-state";

/** A move that can't be made; the message is safe to show to players. */
export class MoveError extends Error {}

/**
 * An online match, as an Active Record. Call `connect()` before using it.
 *
 * Column types are spelled out because the build doesn't emit type metadata.
 * The table itself is defined in supabase/migrations.
 */
@Entity("matches")
export class Match extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "host_id", type: "uuid" })
  hostId!: string;

  @Column({ name: "host_name", type: "text" })
  hostName!: string;

  @Column({ name: "guest_id", type: "uuid", nullable: true })
  guestId!: string | null;

  @Column({ name: "guest_name", type: "text", nullable: true })
  guestName!: string | null;

  @Column({ type: "smallint", array: true, default: () => "'{}'" })
  moves!: number[];

  /**
   * The shuffled power cards, or null for a classic match. Secret: browsers
   * have no access to this column, and players only get `toState()`.
   */
  @Column({ type: "text", array: true, nullable: true })
  deck!: Card[] | null;

  /** An Outcome from the game rules. */
  @Column({ type: "smallint", default: EMPTY })
  outcome!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  /** Starts a match that waits for an opponent. */
  static host(player: Player, deck: Card[] | null): Promise<Match> {
    return Match.create({ hostId: player.id, hostName: player.name, deck }).save();
  }

  /** The match, if `playerId` is one of its two players. */
  static findForPlayer(id: string, playerId: string): Promise<Match | null> {
    return Match.findOne({
      where: [
        { id, hostId: playerId },
        { id, guestId: playerId },
      ],
    });
  }

  /**
   * Takes the free seat. Returns the match if `player` is now, or already
   * was, one of its players, and null if it's full or doesn't exist.
   */
  static async join(id: string, player: Player): Promise<Match | null> {
    // One conditional update, so two visitors can't both take the seat.
    await Match.update(
      { id, guestId: IsNull(), hostId: Not(player.id) },
      { guestId: player.id, guestName: player.name },
    );
    return Match.findForPlayer(id, player.id);
  }

  /** Plays a mark or a card for `playerId`, or throws a MoveError. */
  async play(playerId: string, move: number): Promise<void> {
    const game = replay(this.moves, this.deck);
    if (!this.guestId) throw new MoveError("Your opponent hasn't joined yet.");
    if (game.outcome !== EMPTY) throw new MoveError("This game is over.");
    if (playerId !== (game.turn === X ? this.hostId : this.guestId)) {
      throw new MoveError("It's not your turn.");
    }
    if (!isLegal(game, move)) throw new MoveError("You can't play that now.");

    const moves = [...this.moves, move];
    const { outcome } = play(game, move);
    // Only applies if nobody has moved since this record was loaded.
    const { affected } = await Match.createQueryBuilder()
      .update()
      .set({ moves, outcome })
      .where("id = :id AND cardinality(moves) = :played", {
        id: this.id,
        played: this.moves.length,
      })
      .execute();
    if (!affected) throw new MoveError("The game has moved on.");
    Object.assign(this, { moves, outcome });
  }

  /** The plain data that's safe to send to `playerId`: no one else's cards. */
  toState(playerId: string): MatchState {
    const { id, hostId, hostName, guestId, guestName, moves } = this;
    const { cards } = replay(moves, this.deck);
    const deck = cards && visibleDeck(cards, playerId === hostId ? X : O);
    return { id, hostId, hostName, guestId, guestName, moves, deck };
  }
}
