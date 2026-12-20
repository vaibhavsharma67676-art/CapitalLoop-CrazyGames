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
      subtitle="Property Strategy Board Game • © 2026 Vaibhav Kumar Sharma"
      wide
      onClose={onClose}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
        <CapitalLoopLogo variant="full" size={38} subtitle="Global Strategy Board Game" />
      </div>

      <div className="info-tab-bar" role="tablist" aria-label="Information sections">
        {(
          [
            ['guide', 'How to Play'],
            ['rules', 'Game Rules'],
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
                strategy board game built for desktop and mobile browsers. Jump straight in as a
                guest with zero signup required.
              </p>
            </section>

            <section className="info-section">
              <h3>Core Features</h3>
              <ul>
                <li>
                  <strong>Three Playable Boards:</strong> Global World Edition, Corporate Empire
                  Edition, and Wealth &amp; Luxury Empire &mdash; all powered by one fair game
                  engine.
                </li>
                <li>
                  <strong>Instant Modes:</strong> 1-click Solo vs Smart AI Bots, Online Matchmaking
                  with automatic bot backfill, Private Rooms with invite links, and 2v2 Team Mode.
                </li>
                <li>
                  <strong>Fair Dice &amp; Vote-to-Kick:</strong> Server-side cryptographic dice
                  rolls, anti-stall turn timers, and democratic in-game Vote-to-Kick.
                </li>
                <li>
                  <strong>Deep Strategy Economy:</strong> Live auctions, multi-asset trades,
                  glowing full color sets, optional Bank Loans &amp; Credit System, mortgages, and
                  instant reconnection.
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
          <>
            <section className="info-section">
              <h3>How to Play — Step by Step</h3>
              <ol>
                <li><strong>Jump Straight In:</strong> Pick a guest nickname and click <strong>Play Now</strong> for an instant match against smart AI bots, or choose Online / Friends.</li>
                <li><strong>Customize Your Room:</strong> Choose one of 3 boards, set game speed, Team Mode, or Bank Loans, and invite friends using the room invite link or 5-character code.</li>
                <li><strong>Roll &amp; Move:</strong> Roll the dice on your turn. Doubles grant an extra roll; three doubles in a row send you to Prison. Passing Start pays your Start bonus.</li>
                <li><strong>Buy or Auction:</strong> Buy unowned properties at printed price, or decline to trigger a live open auction (when enabled).</li>
                <li><strong>Complete Sets &amp; Build:</strong> Completing a color set lights up those tiles, doubles base rent, and unlocks houses &amp; hotels.</li>
                <li><strong>Trade Anytime:</strong> Offer cash, properties, and Prison cards. Opponents can accept, decline, or counteroffer &mdash; even while resolving debt.</li>
                <li><strong>Manage Cash &amp; Loans:</strong> Sell buildings, mortgage or return properties to the Bank, or open the optional <strong>Bank</strong> modal for loans when enabled.</li>
                <li><strong>Quick Reactions &amp; Fair Play:</strong> Use Quick Chat &amp; Emoji Reactions to interact safely. Request extra time when needed, or use Vote-to-Kick for inactive players.</li>
                <li><strong>Win the Match:</strong> Bankrupt all rival players (or rival teams in Team Mode) to claim victory.</li>
              </ol>
            </section>
          </>
        )}

        {tab === 'rules' && (
          <>
            <section className="info-section">
              <h3>Complete Game Rules</h3>
              <p className="info-muted">
                Room hosts can customize rules before starting a match; standard defaults are listed
                below.
              </p>
            </section>

            <section className="info-section">
              <h4>Turn Sequence, Timers &amp; Extra Time</h4>
              <ol>
                <li>Turn order is randomized at match start; bankrupt players are skipped.</li>
                <li>On your turn: roll &rarr; resolve tile (buy, auction, rent, tax, card, Prison, Vacation) &rarr; optionally build, trade, mortgage, or manage Bank Loans &rarr; end turn.</li>
                <li>Doubles grant an extra roll; three consecutive doubles send you to Prison (when enabled).</li>
                <li>Turn timers auto-advance stalled turns and remove repeatedly idle players so matches stay fast.</li>
                <li>The active player may request extra time, allowing other players to grant a brief turn extension.</li>
              </ol>
            </section>

            <section className="info-section">
              <h4>Property, Full Sets &amp; Building</h4>
              <ul>
                <li>22 streets in 8 color sets, 4 transit hubs ($25/$50/$100/$200 rent), and 2 utilities (4&times; / 10&times; dice).</li>
                <li>Declining an unowned property starts a live auction (when enabled).</li>
                <li>Completing a color set glows on the board, doubles unimproved rent, and unlocks building once all tiles in the set are unmortgaged.</li>
                <li>Selling buildings refunds 50% of build cost.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Trading, Mortgages &amp; Bank Loans</h4>
              <ul>
                <li>Trade cash, unimproved properties, and Prison cards (also allowed during Debt Resolution).</li>
                <li>Mortgaged properties earn no rent and require mortgage value + interest (default 10%) to unmortgage.</li>
                <li>Optional <strong>Bank Loans</strong> (default Off) allow Collateral Loans or Emergency Express Loans with Start-pass EMI and foreclosure auctions on default.</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Team Mode, Taxes, Vacation &amp; Prison</h4>
              <ul>
                <li><strong>Team Mode (Optional):</strong> Up to 4 teams, $0 teammate rent, shared color sets for building, Team Quick Chat, and shared team victory.</li>
                <li><strong>Taxes &amp; Vacation:</strong> Income Tax offers $200 or 10% net worth; Luxury Tax is $100. Vacation awards the configured reward plus fines pot (if enabled).</li>
                <li><strong>Prison:</strong> Pay $50 bail, use a Prison card, or roll doubles (mandatory bail after 3 failed rolls).</li>
              </ul>
            </section>

            <section className="info-section">
              <h4>Bankruptcy &amp; Fairness</h4>
              <ul>
                <li>Bankrupt players return all properties unmortgaged to the Bank by default (or transfer to the creditor if configured).</li>
                <li>Every roll, timer, trade, loan, and vote is validated server-side for fair play.</li>
              </ul>
            </section>
          </>
        )}

        {tab === 'privacy' && (
          <section className="info-section">
            <h3>Privacy Notice</h3>
            <p>
              CAPITALLOOP operates in instant guest mode and stores only the minimal technical data
              needed for live multiplayer matches:
            </p>
            <ul>
              <li>
                <strong>Guest Session Data:</strong> Chosen guest nickname, theme/audio preferences,
                and a temporary per-room reconnection token stored locally in your browser.
              </li>
              <li>
                <strong>Live Match State:</strong> Active room state is kept temporarily in server
                memory and purged automatically after matches end.
              </li>
              <li>
                <strong>Abuse Prevention:</strong> Temporary rate-limiting prevents spam and keeps
                multiplayer rooms responsive.
              </li>
            </ul>
            <p className="info-muted">
              No account registration, password, or personal contact information is required to play.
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
                <strong>Safe Interaction:</strong> In-game communication uses curated Quick Chat
                presets and Emoji Reactions to keep rooms welcoming for everyone.
              </li>
              <li>
                <strong>Entertainment Only:</strong> CAPITALLOOP is provided &ldquo;as is&rdquo;
                with purely fictional in-game currency and no real-money prizes.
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
