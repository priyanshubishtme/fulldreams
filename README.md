# Full Dreams

Priyanshu Bisht’s personal portfolio. The cover, project gallery, illustrated book and studio share one scrolling page. Everything runs in the browser with native ES modules. No build step, tracking scripts or API keys are required.

## Run locally

Serve this folder over HTTP. Opening index.html as a file will block module imports in some browsers.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:4173/). For hosting, publish index.html together with the src and assets directories. All paths are relative so a project subdirectory works too.

## Edit the portfolio

- Update project names, descriptions, repositories and image captions in `src/projects.js`. Store WebP previews under `assets/work`. Update the decorative wall separately in `src/work.js` if an image is removed.
- Edit the book in `src/chapters.js`. Keep the copy short enough for one phone screen. Each palette supplies the sky, horizon and four hill colors. Sun coordinates use the 1000 by 600 landscape view box.
- Update the introduction, education, experience, contact links and page metadata in `index.html`. The copy button reads the address from the footer.
- Keep shared controls and gesture behavior in `src/controls.js`. Each section has its own stylesheet.
- The ambient music is synthesized locally in `src/sound.js` and remains silent until activated.

## Check changes

Run the dependency-free tests with Node 22.18 or later.

```sh
node --test
```

For a browser pass, test the four navigation links, both arrow controls, touch swipes, initial sound state and email copying. Check the first and last pages of the book with reduced motion turned on. Test at 320, 390, 768 and 1440 pixels wide.

## Content and artwork

- Background, experience and timeline come from [Priyanshu’s earlier portfolio content](https://github.com/priyanshubishtme/new-portfoliio-site/tree/main/src/content).
- The [GitHub profile](https://github.com/priyanshubishtme) lists the projects and technical stacks.
- Driving artwork comes from [Arena Self-Driving](https://github.com/priyanshubishtme/arena-self-driving/tree/main/frontend).
- Storefront and dashboard previews come from [AshaPure](https://github.com/priyanshubishtme/ashapur_customer/tree/main/docs/screenshots).
- The board layout and simulation come from [ZenAlert](https://github.com/priyanshubishtme/zen-alert/tree/main/pcb).
- The analytics design is credited to Rohit Singh Rawat in [LinkPulse](https://github.com/priyanshubishtme/pulse).
- The foothill town preview comes from [Little Universe](https://github.com/priyanshubishtme/cool-website/tree/main/tests/artifacts).
- The cover character and mountain studio are original AI illustrations. The character is a stylized avatar. The landscape in the book is drawn in code.
- DM Sans and Caveat are self-hosted under the SIL Open Font License. License files are included in assets.
