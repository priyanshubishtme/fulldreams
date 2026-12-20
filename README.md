# Full Dreams

Priyanshu Bisht’s personal portfolio. The opening film, cover, rotating project wall, illustrated book, campus photo album and studio share one scrolling page. The site uses native ES modules and the Web Animations API. No build step, tracking scripts or API keys are required.

## Run locally

Serve this folder over HTTP. Opening index.html as a file will block module imports in some browsers.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:4173/). For hosting, publish index.html and resume.html together with the src and assets directories. All paths are relative so a project subdirectory works too.

## How the opening works

The opening lasts 9.22 seconds on its animation clock. The first frame is the
campus in Uttarakhand. A cloud crosses the scene and the view moves into the
studio, where the audience and award clips play inside the window. The frame
then moves past the viewer to reveal the portfolio. The camera and the film
share a clock, so the controls disappear before the header becomes visible.

| Time in the intro | What happens | Where to edit |
| --- | --- | --- |
| 0–1.84 s | Campus, title and leaves | index.html, src/film.css |
| 1.84–2.83 s | Cloud transition and studio reveal | src/timeline.js, src/cinema.js |
| 2.83–6.31 s | Speaker and audience | assets/events/innovista.mp4 |
| 6.12–9.14 s | Award presentation | assets/events/presentation.mp4 |
| 8.38–9.22 s | Camera moves through the frame | src/cinema.js, src/cinema.css |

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
- Use the shared closing colors in `src/horizon.css` for the studio, credentials and footer. Check the lightest part of each blue gradient before changing the text colors.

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

### Behind the screen

Keep the introduction over the dark side of the desk illustration. On small screens the text sits below the image. The short bio and résumé link follow it, with project details in the work section.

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

The browser pass checks all ten project descriptions at seven widths from
320 to 1440 pixels. It measures clearance below the figure and checks for
overflow. It also exercises the splash, section links, rapid page turns,
reduced motion, photo swipes, video cleanup and keyboard disclosure controls.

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
- Driving artwork comes from [Arena Self-Driving](https://github.com/priyanshubishtme/arena-self-driving/tree/main/frontend).
- Storefront and dashboard previews come from [AshaPure](https://github.com/priyanshubishtme/ashapur_customer/tree/main/docs/screenshots).
- The board layout and simulation come from [ZenAlert](https://github.com/priyanshubishtme/zen-alert/tree/main/pcb).
- The analytics design is credited to Rohit Singh Rawat in [LinkPulse](https://github.com/priyanshubishtme/pulse).
- The foothill town preview comes from [Little Universe](https://github.com/priyanshubishtme/cool-website/tree/main/tests/artifacts).
- The cover is an AI illustration based on my photos. My original Prakuti portrait appears on the first page of the book. The opening campus painting is based on my Graphite photo. The illustrated studio window, desk scene, campus painting and back-facing figure use AI-generated artwork. The book landscapes are drawn in code.
- Campus pictures come from my event folders. After Graphic Era, the speaker and audience appear from 00:28.60 to 00:32.08. The intro closes with the award handover from 00:24.02 to 00:25.51 at a slower speed. Both muted stage excerpts come from the Innovista Day 3 recap credited to Tech Geeks and Balaji Panorama.
- Adjust the intro cut in `src/timeline.js`. Playback lives in `src/film.js` and album captions in `src/album.js`. The splash also runs on reloads and direct section URLs. Reduced motion uses a brief still title. The play icon on the cover replays it.
- DM Sans and Caveat are self-hosted under the SIL Open Font License. License files are included in assets.
