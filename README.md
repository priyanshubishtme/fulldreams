# Full Dreams

Priyanshu Bisht’s personal portfolio. The opening film, cover, rotating project wall, illustrated book, campus photo album and studio share one scrolling page. Everything runs in the browser with native ES modules. No build step, tracking scripts or API keys are required.

## Run locally

Serve this folder over HTTP. Opening index.html as a file will block module imports in some browsers.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:4173/). For hosting, publish index.html and resume.html together with the src and assets directories. All paths are relative so a project subdirectory works too.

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

The script exercises the intro, skip and replay controls, reduced motion,
and keyboard access to the certificate and award lists. Review the screenshots
in `test-results/` for the audience cut, the handover, and the contrast
between the desk illustration and the text at six viewport sizes.

For a browser pass, test all five navigation links, dragging and selecting screens, chapter search, photo swipes, film playback, sound and email copying. Check the first and last pages of the book with reduced motion turned on. Test at 320, 390, 768 and 1440 pixels wide.

## Content and artwork

- Background, experience and timeline come from [Priyanshu’s earlier portfolio content](https://github.com/priyanshubishtme/new-portfoliio-site/tree/main/src/content).
- The [GitHub profile](https://github.com/priyanshubishtme) lists the projects and technical stacks.
- Driving artwork comes from [Arena Self-Driving](https://github.com/priyanshubishtme/arena-self-driving/tree/main/frontend).
- Storefront and dashboard previews come from [AshaPure](https://github.com/priyanshubishtme/ashapur_customer/tree/main/docs/screenshots).
- The board layout and simulation come from [ZenAlert](https://github.com/priyanshubishtme/zen-alert/tree/main/pcb).
- The analytics design is credited to Rohit Singh Rawat in [LinkPulse](https://github.com/priyanshubishtme/pulse).
- The foothill town preview comes from [Little Universe](https://github.com/priyanshubishtme/cool-website/tree/main/tests/artifacts).
- The cover is an AI illustration based on my photos. My original Prakuti portrait appears on the first page of the book. The opening campus painting is based on my Graphite photo. The illustrated desk scene, campus painting and back-facing figure use AI-generated artwork. The book landscapes are drawn in code.
- Campus pictures come from my event folders. After Graphic Era, the speaker and audience appear from 00:28.60 to 00:32.08. The intro closes with the award handover from 00:24.02 to 00:25.51 at a slower speed. Both muted stage excerpts come from the Innovista Day 3 recap credited to Tech Geeks and Balaji Panorama.
- Adjust the eight-second cut in `src/timeline.js`. Playback lives in `src/film.js` and album captions in `src/album.js`. The splash also runs on reloads and direct section URLs. Reduced motion uses a brief still title. The play icon on the cover replays it.
- DM Sans and Caveat are self-hosted under the SIL Open Font License. License files are included in assets.
