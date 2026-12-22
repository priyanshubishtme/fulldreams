# Full Dreams

Priyanshu Bisht’s personal portfolio. The opening film, cover, rotating project wall, illustrated book, campus photo album and bio share one scrolling page. The site uses native ES modules and the Web Animations API. No build step, tracking scripts or API keys are required.

## Run locally

Serve this folder over HTTP. Opening index.html as a file will block module imports in some browsers.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:4173/). For hosting, publish index.html and resume.html together with the src and assets directories. All paths are relative so a project subdirectory works too.

## How the opening works

The campus illustration sits inside a centered frame with the controls and
contact links in the surrounding blue margin. The frame switches from
landscape to portrait on narrow screens. It stays still for 1.5 seconds
after the campus image is ready. The first motion belongs to the cloud.
Resizing during playback updates the studio camera on its existing clock.
Closing the film removes its resize listener before the next replay.

Skip and Escape also work during image loading. The opening lasts 9.22 seconds on its animation clock. The first frame is the
campus in Uttarakhand. A cloud crosses the scene and the view moves into the
studio, where the audience and award clips play inside the window. The frame
then moves past the viewer to reveal the portfolio. The camera and the film
share a clock, so the controls disappear before the header becomes visible.

| Time in the intro | What happens | Where to edit |
| --- | --- | --- |
| 0–1.50 s | Still campus and name | index.html, src/film.css |
| 1.50–2.83 s | Cloud transition and studio reveal | src/timeline.js, src/cinema.js |
| 2.83–6.31 s | Speaker and audience | assets/events/innovista.mp4 |
| 6.12–9.14 s | Award presentation | assets/events/presentation.mp4 |
| 8.38–9.22 s | Camera moves through the frame | src/cinema.js, src/cinema.css |

The initial still is part of the cut. Its duration is controlled by
`stillDuration` in `src/timeline.js`. The progress bar starts when the still
ends. The first image is preloaded, and `src/opening.js` allows the browser
to paint it before starting the playback clock. If decoding stalls, the
timer releases the wait after 1.2 seconds. Cancelling the wait also cancels
its pending paint callback so an old replay cannot start over a new one.

The overlaps are intentional. Source offsets in the timeline are milliseconds
relative to the bundled clips. The gallery plays those clips independently.
The skip button and Escape close the film and stop its media. The cover's
play control starts a fresh replay. A link to a section keeps its destination.

The studio illustration is 1672 by 941 pixels. The opening spans roughly
30.4% to 69.6% horizontally and 19.8% to 63% vertically. If the illustration
changes, adjust the wall cutout, the view inset and the camera calculations
together. Inspect both portrait and landscape frames with the speaker visible.

## Edit the portfolio

- Update project names, descriptions, repositories and image captions in `src/projects.js`. Store WebP previews under `assets/work`. The rotating wall reads from that list.
- Edit the book in `src/chapters.js`. The print on each spread opens at full size. Use a short caption and descriptive alt text. Image names resolve through `src/prints.js`. Keep the copy short enough for one phone screen. Each palette supplies the sky, horizon and four hill colors. Sun coordinates use the 1000 by 600 landscape view box.
- Update the introduction, education, experience, contact links and page metadata in `index.html`. The copy button reads the address from the footer.
- Keep shared controls and gesture behavior in `src/controls.js`. Each section has its own stylesheet.
- The ambient music is synthesized locally in `src/sound.js` and stays off until a visitor turns it on. The film and cover share a single sound control state.

### Navigation and motion

- Keep the opening title on fresh loads, reloads and direct links. Start the film when the tab is visible. Preserve the destination after dismissal.
- Regular scrolling follows the page. Long section jumps use a short dissolve in browsers with View Transitions support. Leave native anchor navigation available for reduced motion and other browsers.
- Keep the 3D page turn below 500 ms and the single-page transition below 300 ms. The paper model in `src/page-turn.js` uses equal-width segments so the sheet can bend without changing length.
- Use the shared closing colors in `src/horizon.css` for the bio, credentials and footer. Check the lightest part of each blue gradient before changing the text colors.

### Selected work and the book

The project wall and its description occupy separate grid rows. Keep the
figure inside the first row. The second row grows with the title, description,
stack and actions. Avoid fixed bottom offsets for the description. Adding a
long project name should never push text behind the figure.

The book uses a curved sheet on wide screens. A moving shadow follows its free
edge. On narrow screens, a curved clipping path reveals the next page and runs
in reverse on the way back. Temporary page copies are inert during the turn.
Rapid inputs update the pending destination, and resizing settles the active
turn. With reduced motion the page changes immediately.

### Project wall

The wall rotates four rows together. The first project starts in the
second row, directly above the viewing axis. With fifteen projects the
rows start four entries apart. The three central columns have twelve
different previews. The next columns bring the other projects into view. Every row loops through the full list. Drag sideways or
use the arrow keys to move between screens. Press Escape to return to the
wall, or select the active project again.

When adding a project, use the repository slug exactly as it appears on
GitHub. Give each entry its own title, short description and technology
list. The image field is the filename without the WebP extension. Check
that the important part of the image stays above the title gradient on
both narrow and wide screens.

Each row uses a fixed fraction of the room height. Keep that spacing
independent of the selected screen's size so it travels smoothly as it
grows. The selected preview shows the complete image. A softened copy of
the same artwork fills any remaining space on the sides.

The geometry in `src/wall-layout.js` sets the angle and radius from the
catalogue size. Adjust panel width in `src/gallery.css` to change the
visual scale. Keep the angle and width ratio together so adjacent screens
meet when the catalogue grows.

### Photo wall and bio

The line between the introduction and “What I do” shares the text gutters.
The first résumé row keeps its own top border only in the stacked layout.

The wall shows all twelve moments, including the two film links. Thumbnails
are cropped only in the grid. The viewer fits the original photo or video.
Use the album entries in `src/album.js` to edit the order, captions and alt text.
Keep the grid and its breakpoints in `src/memories.css`. The book uses a separate
stylesheet for its prints.

| Viewport width | Prints per row | Rows for the current album |
| --- | ---: | ---: |
| Up to 500 px | 2 | 6 |
| 501–760 px | 3 | 4 |
| 761–1150 px | 4 | 3 |
| Above 1150 px | 6 | 2 |

Film thumbnails have a play icon. Keep “Play film” in the accessible label
so the action is clear when browsing with a screen reader. The visible
caption omits those words to keep adjacent photo edges aligned.

The Info link goes straight to the short personal introduction, followed by
What I do, the résumé link, certificates, awards and contact details. The
`#background` anchor still points directly to the work and education summary.

### Certificates and awards

The two panels under “Beyond the classroom” use native HTML disclosures.
Edit the lists in `index.html`. Each entry has a title, an issuer or result,
and optionally a completion date and a public verification link.
Use the link printed on the certificate. Keep private scans, registration
numbers and original résumés outside the site.

When changing a featured course, update its link in the printable résumé too.
Check that each panel opens with Enter or Space on a focused heading and that
Tab reaches each certificate link. Both panels should work with scripts off.

Edit the résumé in `resume.html`. Print at A4 with no margins or headers and save to `assets/Priyanshu-Bisht.pdf` after updating it.

## Check changes

Run the dependency-free tests with Node 22.18 or later.

```sh
node --test
```

### Optional browser checks

With Playwright and Chromium installed locally, run the following against the
development server. Set the BROWSER_CHANNEL environment variable to msedge
to use an installed copy of Edge instead.

```sh
node verify-portfolio.mjs http://127.0.0.1:4173/
```

The opening check samples the rendered frame at 0 and 1400 ms. Those images
should match exactly. At 2000 ms the cloud should be visible. A second check
delays the image decode and exercises Skip followed immediately by Replay.

The browser pass checks all fifteen project descriptions at seven widths from
320 to 1440 pixels. It measures clearance below the figure and checks for
overflow. At phone and desktop widths it follows the keyboard selection
around the wall, decodes each preview and checks the GitHub destination.
It also tests fast arrow presses with motion enabled and measures the
divider alignment at the same widths as the bio screenshots.

The rest of the browser pass exercises the splash, section links, rapid page turns,
reduced motion, photo swipes, video cleanup and keyboard disclosure controls.

The resize pass keeps the page open while switching between wide, narrow
and short landscape windows. Check the campus screenshots for clear
space above and below the artwork. The rows screenshots show the resting
wall. The rotation check clicks a moving screen, resizes the window during
selection and checks that returning to the wall resumes motion.

Review the resulting images in `test-results/`. Set the PREVIEW_DIR environment
variable to give each run a separate folder. The film screenshots should
show both sides of the audience cut and the award handover. Compare
`work760.jpg` with the narrow layouts and make sure the figure clears the copy.
Check the bio and footer at the same widths. Screenshots are excluded from Git.

The contrast tests use the declared palette and the brightest footer stop.
Against #10415f, cream #fff6dc measures about 10.0:1 and the secondary
text #d2ebf5 measures 8.7:1. Check photographic backgrounds separately
because lighting varies across an image. The tests use W3C guidance on
[contrast for text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
and [contrast for controls](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
These checks cover the selected colors only.

For a manual pass, test all five navigation links, dragging and selecting screens, chapter search, photo swipes, film playback, sound and email copying. Check the first and last pages of the book with reduced motion turned on. Test at 320, 390, 768 and 1440 pixels wide.

## Content and artwork

- Background, experience and timeline come from [Priyanshu’s earlier portfolio content](https://github.com/priyanshubishtme/new-portfoliio-site/tree/main/src/content).
- The [GitHub profile](https://github.com/priyanshubishtme) lists the projects and technical stacks.
- [GitFaces](https://github.com/priyanshubishtme/git-faces) supplies the template picker from `public/guides/design.webp`.
- [Warmline](https://github.com/priyanshubishtme/warmline) supplies the winter board from `docs/board-light.jpg`.
- [Typo](https://github.com/priyanshubishtme/typo) supplies the radio cabin from `public/cabin.png`.
- The handwriting preview is a capture of the [Inkback home page](https://priyanshubishtme.github.io/inkback/).
- The Find Skills preview comes from `docs/screens/welcome.jpg` in [Skillbound](https://github.com/priyanshubishtme/skillbound).
- The Express route comes from `frontend/express.jpg` in [Arena Self-Driving](https://github.com/priyanshubishtme/arena-self-driving).
- Storefront and dashboard previews come from [AshaPure](https://github.com/priyanshubishtme/ashapur_customer/tree/main/docs/screenshots).
- The board layout and simulation come from [ZenAlert](https://github.com/priyanshubishtme/zen-alert/tree/main/pcb).
- The analytics design is credited to Rohit Singh Rawat in [LinkPulse](https://github.com/priyanshubishtme/pulse).
- The foothill town preview comes from [Little Universe](https://github.com/priyanshubishtme/cool-website/tree/main/tests/artifacts).
- The cover is an AI illustration based on my photos. My original Prakuti portrait appears on the first page of the book. The opening campus painting is based on my Graphite photo. The illustrated studio window, campus painting and back-facing figure use AI-generated artwork. The book landscapes are drawn in code.
- Campus pictures come from my event folders. After Graphic Era, the speaker and audience appear from 00:28.60 to 00:32.08. The intro closes with the award handover from 00:24.02 to 00:25.51 at a slower speed. Both muted stage excerpts come from the Innovista Day 3 recap credited to Tech Geeks and Balaji Panorama.
- Adjust the intro cut in `src/timeline.js`. Playback lives in `src/film.js` and album captions in `src/album.js`. The splash also runs on reloads and direct section URLs. Reduced motion uses a brief still title. The play icon on the cover replays it.
- DM Sans and Caveat are self-hosted under the SIL Open Font License. License files are included in assets.
