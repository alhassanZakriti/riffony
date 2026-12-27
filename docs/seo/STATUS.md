# SEO status

Last updated: 27 December 2026. Branch: `seo`. Nothing here is live until this branch is merged and deployed.

## Pages

Titles end in " | Riffony" in search results.

| Page | Title | Status | Works without an account |
|---|---|---|---|
| `/` | Rhythm Timing Test for Guitar Players | New copy in place | Timing test |
| `/tempo` | Guess the BPM Game for Guitar Players | New copy in place | Timing test only |
| `/fretboard` | Guitar Fretboard Note Quiz: Name the Note | New copy in place | 5 questions |
| `/tuner` | Free Online Guitar Tuner, 7 Tunings | New copy in place | Everything |
| `/daily-puzzle` | Daily Music Puzzle for Guitar Players | New copy in place | Everything |
| `/notes` | Play the Note You See on Guitar | New copy in place | Reading only |
| `/fingers` | Guitar Finger Independence Game | New copy in place | Reading only |
| `/voice` | Singing Pitch Accuracy Test for Guitarists | New copy in place | Reading only |
| `/neck-run` | Neck Run: 3D Guitar Note Game in Browser | New copy in place | Reading only |
| `/guides` | Guitar Practice Guides | New page | Everything |
| `/guides/milliseconds-off-the-beat` | How Many Milliseconds Off the Beat Is Noticeable? | New page, draft approved 27 December 2026 | Everything |

## Done

- Every open question in the copy was answered from the code. None is left on the site.
- Sharing titles, descriptions and pictures match the new copy.
- `npm run build`, then `npm run test:pages`, checks every public page as a signed-out visitor: it opens, has one title, description and main heading of its own within the length limits, names its own address, has no open question, and links to nothing missing or behind sign-in.

- The timing guide only uses numbers checked against the full text of its three sources, which the page lists. Numbers from papers that could not be opened were left out.
- The footer links to the guides, and the homepage links to the timing guide.

## Waiting

- Merging and deploying need approval.

## Deployments

Vercel does not deploy this branch automatically (`git.deploymentEnabled` in `vercel.json`). To get a preview, first make sure previews don't use the live database, then remove that setting.
