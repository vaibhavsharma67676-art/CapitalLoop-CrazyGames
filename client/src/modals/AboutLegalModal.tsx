import { useState } from 'react';
import { CapitalLoopLogo } from '../assets/CapitalLoopLogo';
import { ModalShell } from './ModalShell';

export type InfoModalTab = 'about' | 'guide' | 'rules' | 'privacy' | 'terms';

interface AboutLegalModalProps {
  initialTab?: InfoModalTab;
  onClose: () => void;
}

export function AboutLegalModal({ initialTab = 'rules', onClose }: AboutLegalModalProps) {
  const [tab, setTab] = useState<InfoModalTab>(initialTab);

  return (
    <ModalShell
      title="CAPITALLOOP"
      subtitle="Property-Trading Board Game • © 2026 Vaibhav Kumar Sharma"
      wide
      onClose={onClose}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
        <CapitalLoopLogo variant="full" size={38} subtitle="Global Strategy Board Game" />
      </div>

      <div className="info-tab-bar" role="tablist" aria-label="Information sections">
        {(
          [
            ['rules', 'Game Rules'],
            ['guide', 'How to Play'],
            ['about', 'About'],
            ['privacy', 'Privacy'],
            ['terms', 'Terms'],
          ] as Array<[InfoModalTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`btn btn-xs ${tab === key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="info-tab-body">
        {tab === 'about' && (
          <>
            <section className="info-section">
              <h3>About CAPITALLOOP</h3>
              <p>
                CAPITALLOOP is a fast-paced, server-authoritative multiplayer property-trading
                board game built for mobile and desktop browsers.
              </p>
            </section>

            <section className="info-section">
              <h3>Core Features</h3>
              <ul>
                <li>
                  <strong>Three Playable Boards:</strong> Global World Edition, Corporate Empire
                  Edition, and Wealth &amp; Luxury Empire — all powered by the same authoritative
                  game engine.
                </li>
                <li>
                  <strong>Three Game Modes:</strong> Play vs Smart AI Bots, Online Matchmaking with
                  auto-bot fill, or Private Rooms with Friends (including 2v2 Team Mode).
                </li>
                <li>
                  <strong>Fair Cryptographic Dice:</strong> Every roll is generated server-side
                  using cryptographic randomness with zero bias.
                </li>
                <li>
                  <strong>Full Strategy Economy:</strong> Live auctions, player-to-player trades,
                  mortgages, Vacation rewards, progressive 1–4 houses &amp; hotels, and instant
                  reconnection.
                </li>
              </ul>
            </section>

            <section className="info-section">
              <h3>Creator &amp; Credits</h3>
              <p>
                Created and maintained by <strong>Vaibhav Kumar Sharma</strong>.
              </p>
              <p className="info-muted">
                © 2026 Vaibhav Kumar Sharma. All rights reserved. Open-source libraries (React,
                Vite, TypeScript, Express, Socket.IO, Zod, Helmet) remain the property of their
                respective authors.
              </p>
            </section>
          </>
        )}

        {tab === 'guide' && (
          <section className="info-section">
            <h3>How to Play — Step by Step</h3>
            <ol>
              <li><strong>Instant Guest Play:</strong> Pick a guest nickname and jump straight into a match — no account required.</li>
              <li><strong>Play vs Bots:</strong> Choose 1 to 5 AI opponents (Easy, Medium, Hard, or Expert) that follow the exact same rules and fair dice as human players.</li>
              <li><strong>Play Online:</strong> Select your board, player count, and game speed. Smart AI bots fill open seats automatically if needed so matches start fast.</li>
              <li><strong>Private Friends Room:</strong> Create a private room and share the CrazyGames invite link or 5-character room code with friends.</li>
              <li><strong>Ready up:</strong> Every player taps Ready; the host starts the match with randomized turn order.</li>
              <li><strong>Read the board:</strong> 40 tiles — 22 properties in 8 color sets, 4 transit hubs, 2 utilities, tax tiles, card decks, Prison, and Vacation.</li>
              <li><strong>Roll &amp; Move:</strong> Tap Roll on your turn. Rolling doubles grants another roll (three doubles in a row sends you to Prison). Passing Start pays the Start bonus.</li>
              <li><strong>Buy or Auction:</strong> Landing on an unowned property lets you buy it at printed price — or decline to trigger an auction (when enabled).</li>
              <li><strong>Rent &amp; Color Sets:</strong> Landing on a rival property pays rent to its owner. Completing a color set doubles base street rent and unlocks building.</li>
              <li><strong>Trade:</strong> Offer cash, properties, and Prison cards to other players. Trades also work while you are in debt.</li>
              <li><strong>Build &amp; Sell:</strong> Build 1–4 houses and upgrade to Hotels on complete sets. Sell buildings anytime for half the build cost.</li>
              <li><strong>Mortgage &amp; Debt:</strong> Mortgage properties for quick cash, or resolve debt by selling buildings, mortgaging, or trading before declaring bankruptcy.</li>
              <li><strong>Turn Timer &amp; Extra Time:</strong> Each turn has a synced server countdown. Expired turns auto-resolve safely so nobody can stall the match.</li>
              <li><strong>Winning:</strong> Be the last solvent player (or team in Team Mode) standing to win the match.</li>
            </ol>
          </section>
        )}

        {tab === 'rules' && (
          <>
            <section className="info-section">
              <h3>Complete Game Rules</h3>
              <p className="info-muted">
                These rules describe the actual CAPITALLOOP engine. Room hosts can customize values
                in the lobby; defaults are shown below.
              </p>
            </section>

            <section className="info-section">
              <h4>Turn Sequence</h4>
              <ol>
                <li>Turn order is fixed after a randomized start; bankrupt players are skipped.</li>
                <li>On your turn: roll the dice → resolve the landing tile (buy, auction, rent, tax, card, prison, vacation) → optionally build, trade, or mortgage → end your turn.</li>
                <li>Rolling doubles grants an extra roll (when enabled). Three doubles in one turn sends you to Prison.</li>
                <li>Server-synced turn timers auto-resolve expired turns safely so matches never stall.</li>
              </ol>
            </section>

            <section className="info-section">
              <h4>Extra-Time Grants</h4>
              <ul>
                <li>Non-active players can grant the active player bonus time when requested.</li>
                <li>All extensions are logged and synchronized across every player&rsquo;s screen.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Dice &amp; Movement</h4>
              <ul>
                <li>Two six-sided dice, rolled server-side with cryptographic RNG.</li>
                <li>Tokens move clockwise; passing Start pays the pass-Start bonus (default $200).</li>
                <li>Action cards can move you to specific tiles, the nearest transit/utility, relative steps, or Prison.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Property &amp; Rent</h4>
              <ul>
                <li>22 streets in 8 color sets, 4 transit hubs, and 2 utilities.</li>
                <li>Unowned property: buy at printed price, or decline to trigger an auction (when enabled).</li>
                <li>Completing a color set doubles base street rent (when enabled).</li>
                <li>Transit rent: $25 / $50 / $100 / $200 for 1–4 hubs owned. Utilities: dice ×4 with one, ×10 with both.</li>
                <li>Mortgaged properties collect no rent and must be unmortgaged before building.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Building &amp; Selling Rules</h4>
              <ul>
                <li>Build only on complete color sets; houses cost the printed house price, hotels the hotel price.</li>
                <li>Even-building mode (optional) requires even distribution across the set when building or selling.</li>
                <li>Selling buildings refunds half the build cost and works anytime, including during Debt Resolution.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Trading, Mortgages &amp; Debt</h4>
              <ul>
                <li>Trades can include cash, unbuilt properties, and Get Out of Prison cards.</li>
                <li>Debt never blocks accepting a valid trade — a debtor may accept to raise funds and settle debt.</li>
                <li>Mortgaging pays mortgage value immediately; unmortgaging costs mortgage value plus configured interest (default 10%).</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Taxes, Vacation &amp; Prison</h4>
              <ul>
                <li>Income Tax: pay flat $200, 10% of cash, or choose between them. Luxury Tax is a flat $100.</li>
                <li>Vacation awards the configured bonus (and accumulated tax pot when enabled).</li>
                <li>Prison: pay $50 bail, use a Prison card, or roll doubles. After 3 unsuccessful turns, bail is paid automatically.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Bankruptcy &amp; Winning</h4>
              <ul>
                <li>Declaring bankruptcy eliminates you and transfers assets per room settings.</li>
                <li>The last solvent player or team wins immediately, with final rankings by net worth.</li>
              </ul>
            </section>
          </>
        )}

        {tab === 'privacy' && (
          <section className="info-section">
            <h3>Privacy Notice</h3>
            <p>
              CAPITALLOOP operates as an instant guest-play game and uses minimal session data to
              run live multiplayer rooms:
            </p>
            <ul>
              <li>
                <strong>Gameplay Session Data:</strong> Guest nickname, temporary per-room
                reconnection token stored in your browser, and active room state.
              </li>
              <li>
                <strong>Abuse Prevention:</strong> Temporary server-side rate limiting keeps rooms
                fair and prevents spam.
              </li>
              <li>
                <strong>Platform SDK &amp; Ads:</strong> Advertising, analytics, and platform
                features on CrazyGames are handled through the official CrazyGames SDK in
                accordance with the platform&rsquo;s privacy policies.
              </li>
            </ul>
            <p className="info-muted">
              No game account registration is required. Expired room snapshots are automatically
              removed by the server.
            </p>
          </section>
        )}

        {tab === 'terms' && (
          <section className="info-section">
            <h3>Terms of Play</h3>
            <ul>
              <li>
                <strong>Fair Play:</strong> Attempting to exploit, spoof, spam, or disrupt active
                rooms or matchmaking queues may result in rate-limiting or removal.
              </li>
              <li>
                <strong>Safe Interactions:</strong> Rooms use curated Quick Chat phrases and Emoji
                Reactions to keep matches friendly for all players.
              </li>
              <li>
                <strong>Entertainment Only:</strong> CAPITALLOOP uses purely fictional in-game
                currency with no real-money prizes or gambling.
              </li>
            </ul>
            <p className="info-muted">© 2026 Vaibhav Kumar Sharma. All rights reserved.</p>
          </section>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </ModalShell>
  );
}
