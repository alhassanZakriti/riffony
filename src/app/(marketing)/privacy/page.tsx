import { BRAND } from "@/lib/product/brand";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/privacy");

export default function PrivacyPage() {
  return (
    <article className="prose-invert mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="heading-caps text-3xl">Privacy Policy</h1>
      <p className="mt-4 text-base text-muted">
        When you create an account, we store your email address, your name if you add one, training progress, settings, and daily puzzle
        results in a cloud database, so your progress follows you between devices. The database is hosted by Neon in
        Frankfurt, Germany.
      </p>
      <p className="mt-3 text-base text-muted">
        If you sign up with a password, we store it in hashed form, not as readable text. If you sign in with Google, we
        receive your name, email address, and profile picture from Google, along with the sign-in tokens Google issues.
        Each time you sign in, we also record your IP address and browser type.
      </p>
      <p className="mt-3 text-base text-muted">
        A copy of your progress is kept in this browser’s local storage while you use RIFFONY. Signing out removes that
        copy after it has been saved to your account.
      </p>
      <p className="mt-3 text-base text-muted">
        Microphone and MIDI access are requested only when you open modules that need them, and audio processing happens
        in your browser. Clearing site data removes the copy in this browser, but not the progress saved to your account.
        On the Songs page, sound from the microphone, a file or a tab you share is analysed on your device and never saved
        or sent, and the chords, names and links you save stay in this browser only. If you choose to play a song’s video
        there, the player loads from YouTube or TikTok, and their own privacy policies apply. A link to an audio file is
        fetched from its site when you ask for it.
      </p>
      <p className="mt-3 text-base text-muted">
        When you paste a link to a song, it is sent to our server, which asks YouTube, TikTok, Spotify or SoundCloud what
        the page is called. We don’t keep the link. When you request a song, we store its name, how many times it was asked
        for and when it was last asked for, but not who asked.
      </p>
      <p className="mt-3 text-base text-muted">
        We count visits to see how people find RIFFONY. For each visit we note the site or link that led here, the first
        page opened, the country, and whether it was a phone, tablet or computer. We also count
        how many visits start or finish a free try or open the sign-up page. Visits are not tied to you, and we don’t
        use tracking cookies. If you create an account during a visit, we save those same details with your account.
        We also look at how the app is used, such as sign-ups and exercises completed, to improve it.
      </p>
      <p className="mt-3 text-base text-muted">
        If you buy a paid plan, Paddle sells it to you. We give Paddle your email address and account number when you open
        the checkout, and you enter your payment details with Paddle, so we never see them. Paddle tells us which plan you
        have, whether it is paid and when it renews, and we keep that with your account. While paid plans are on sale, the
        pricing page loads prices from Paddle. See{" "}
        <a href="https://www.paddle.com/legal/privacy" className="text-fg underline underline-offset-2">
          Paddle’s privacy policy
        </a>
        .
      </p>
      <p className="mt-3 text-base text-muted">
        When you write to us from the contact page, your email address and message are sent to our inbox through Resend, an
        email delivery service. We use them only to answer you.
      </p>
      <p className="mt-3 text-base text-muted">
        To ask about your data or have your account deleted, email{" "}
        <a href={`mailto:${BRAND.contactEmail}`} className="text-fg underline underline-offset-2">
          {BRAND.contactEmail}
        </a>
        .
      </p>
    </article>
  );
}
