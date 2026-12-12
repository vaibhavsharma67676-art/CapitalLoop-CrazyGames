import { LegalLayout } from './LegalLayout';

interface PrivacyPageProps {
  onOpenRules?: () => void;
}

export function PrivacyPage({ onOpenRules }: PrivacyPageProps) {
  return (
    <LegalLayout
      title="Privacy Policy"
      updatedLabel="Last updated: December 2026"
      onOpenRules={onOpenRules}
    >
      <p>
        CapitalLoop (&ldquo;the Service&rdquo;) is an instant guest-play multiplayer board game.
        This Privacy Policy explains what data the game processes, why it is needed, and the
        choices you have. CapitalLoop is hosted and distributed through the CrazyGames
        platform; when you play on CrazyGames, CrazyGames&rsquo; own privacy policy also applies
        to platform-level data collection.
      </p>

      <h2 id="guest-play">1. Guest Play &amp; No Account Required</h2>
      <p>
        You never need an account to play. Guests pick a nickname and enter a match directly.
        No email address, phone number, or password is required for any gameplay feature.
      </p>

      <h2 id="session-data">2. Multiplayer Session Data</h2>
      <p>To run live matches the game processes the following transient data:</p>
      <ul>
        <li><strong>Nickname, token and color:</strong> the guest nickname you enter and the emoji token / ring color you pick, shared with other players in the same room.</li>
        <li><strong>Reconnection token:</strong> a temporary per-room session token stored in your browser&rsquo;s local storage so you can instantly reconnect after a refresh or brief disconnect.</li>
        <li><strong>Room state:</strong> the live game board state for the room you occupy, held in server memory while the room is active.</li>
      </ul>

      <h2 id="optional-accounts">3. Optional Player Accounts</h2>
      <p>
        If you voluntarily create a free account, we additionally store the username, a
        display email, a scrypt-hashed password (the plain password is never stored), your XP
        level, match statistics, match history and — only if you upload one — a profile
        picture. This data exists solely to power your profile, XP progress, match history
        and the leaderboard. Accounts are purely additive: every gameplay feature works
        without one.
      </p>

      <h2 id="network-security">4. Abuse Prevention &amp; Network Security</h2>
      <p>
        IP addresses are processed temporarily in server memory for rate limiting, room
        kick enforcement and matchmaking integrity, and are scrubbed before any room snapshot
        is persisted. Server logs may transiently contain connection identifiers for
        debugging and are rotated regularly.
      </p>

      <h2 id="chat">5. Chat &amp; User Interaction</h2>
      <p>
        In-room communication uses curated quick-chat phrases and emoji reactions. Messages
        are relayed to room members and retained only while the room is active. The game
        respects the platform <em>Disable Chat</em> setting: when chat is disabled by the
        player or the platform, no chat features are available.
      </p>

      <h2 id="sdk-ads-analytics">6. CrazyGames SDK, Advertising &amp; Analytics</h2>
      <p>
        This build integrates the official CrazyGames SDK v3 for gameplay events, invite
        links, and in-game advertising. Ad delivery, consent management, and platform
        analytics are governed by CrazyGames&rsquo; privacy policy. The game itself does not
        embed any third-party advertising network, tracker, or analytics SDK beyond the
        official CrazyGames SDK.
      </p>

      <h2 id="third-party-assets">7. Third-Party Assets</h2>
      <p>
        Typography stylesheets are loaded from Google Fonts
        (<code>fonts.googleapis.com</code> / <code>fonts.gstatic.com</code>). No other
        external third-party scripts are embedded in the game bundle.
      </p>

      <h2 id="retention">8. Retention &amp; Deletion</h2>
      <p>
        No user account is required to play. Inactive room snapshots are automatically purged
        by the server after expiry. You can clear local browser storage at any time to remove
        your saved nickname, theme, and session preferences. Account holders may request
        deletion of their account and statistics through the{' '}
        <a href="/contact">Contact Us</a> page.
      </p>

      <h2 id="children">9. Children &amp; Age Rating</h2>
      <p>
        The game contains no violence, sexual content, profanity or gambling with real
        money, and is rated for general audiences in line with platform age ratings. We do
        not knowingly collect personal data from children beyond what is described above.
      </p>

      <h2 id="changes">10. Changes to This Policy</h2>
      <p>
        This policy may be updated as the game evolves. Material changes will be reflected
        by the &ldquo;Last updated&rdquo; date above. Questions or requests can be sent via
        the <a href="/contact">Contact Us</a> page.
      </p>
    </LegalLayout>
  );
}
