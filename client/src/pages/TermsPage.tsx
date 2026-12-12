import { LegalLayout } from './LegalLayout';

interface TermsPageProps {
  onOpenRules?: () => void;
}

export function TermsPage({ onOpenRules }: TermsPageProps) {
  return (
    <LegalLayout
      title="Terms &amp; Conditions"
      updatedLabel="Last updated: December 2026"
      onOpenRules={onOpenRules}
    >
      <p>
        These Terms &amp; Conditions (&ldquo;Terms&rdquo;) govern your use of CapitalLoop
        (&ldquo;the Service&rdquo;), a multiplayer property-trading board game distributed
        through the CrazyGames platform. By playing CapitalLoop you agree to these Terms. If
        you do not agree, please do not use the Service.
      </p>

      <h2 id="acceptable-use">1. Acceptable Use &amp; Fair Play</h2>
      <p>
        CapitalLoop is server-authoritative: dice rolls, rent, trades, and all outcomes are
        computed exclusively by the game server. Attempting to exploit, spoof, spam, flood,
        or disrupt active rooms, matchmaking queues, or the servers themselves may result in
        rate limiting, removal from rooms, or blocking of abusive traffic. Automated
        tooling (bots or scripts masquerading as human players) in public matchmaking is
        prohibited.
      </p>

      <h2 id="accounts">2. Guest Play &amp; Optional Accounts</h2>
      <p>
        All gameplay is available to guests. Optional free accounts add XP levels,
        persistent statistics, match history, and leaderboard placement. You are
        responsible for safeguarding your account password. One person may hold one
        account; duplicate accounts intended to manipulate leaderboards may be removed.
      </p>

      <h2 id="user-interaction">3. Player Interaction &amp; Conduct</h2>
      <p>
        Rooms use curated Quick Chat phrases and Emoji Reactions to keep matches safe.
        Harassment, hate speech, or deliberate disruption of other players&rsquo;
        experience — including via nicknames, chosen emoji tokens, or chat — may lead to
        removal from rooms and, where necessary, account-level action. The game respects
        the platform <em>Disable Chat</em> setting.
      </p>

      <h2 id="entertainment">4. Entertainment Only — No Real Money</h2>
      <p>
        All in-game currency, prices, rents, taxes, rewards, and balances are{' '}
        <strong>entirely fictional</strong> and exist only within a match. CapitalLoop
        offers no real-money gambling, prizes, purchases, premium currency, or
        microtransactions. Winning or losing has no financial value.
      </p>

      <h2 id="intellectual-property">5. Intellectual Property</h2>
      <p>
        CapitalLoop, its boards, tile layouts, artwork, code, and content are original
        works. Brand-flavored board names and industry monograms are fictional flavor
        only and are not affiliated with, endorsed by, or connected to any real-world
        company. Open-source libraries (React, Vite, TypeScript, Express, Socket.IO,
        Zod) remain the property of their respective authors under their own licenses.
      </p>

      <h2 id="availability">6. Service Availability &amp; Matches</h2>
      <p>
        Multiplayer matches depend on server availability. Rooms, player sessions, and
        queued matchmaking entries may be cleared during maintenance, restarts, or after
        inactivity timeouts. We aim for instant reconnection but cannot guarantee that
        any individual match, room, or session persists indefinitely.
      </p>

      <h2 id="liability">7. Limitation of Liability</h2>
      <p>
        The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
        warranties of any kind, express or implied. To the maximum extent permitted by
        law, the creator of CapitalLoop shall not be liable for any indirect,
        incidental, special, or consequential damages arising from your use of the
        Service.
      </p>

      <h2 id="changes">8. Changes to These Terms</h2>
      <p>
        These Terms may be updated as the game evolves; the &ldquo;Last updated&rdquo;
        date above reflects the current version. Continued play after an update
        constitutes acceptance of the revised Terms. Questions may be sent via the{' '}
        <a href="/contact">Contact Us</a> page.
      </p>
    </LegalLayout>
  );
}
