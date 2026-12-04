# A visual reference guide for Jambaloop

The shelf, television and phone serve different audiences. The shelf helps a group choose. The TV shows what everyone can see. The phone identifies the player’s next action. The following illustrated references give us ways to judge each screen while keeping the artwork original to Jambaloop.

| Design decision | Pattern to use in Jambaloop | Common mistake to watch for | Illustrated reference |
| --- | --- | --- | --- |
| Colour and identity | Give each show a background, readable text, accent and secondary surface. Test each foreground against the surface beneath it. Use a suit, shape, text or outline alongside an important colour. | A pale label disappearing against artwork, or two cards distinguishable only by hue. | [Adobe Spectrum colour relationships](https://spectrum.adobe.com/page/color-system/) · [Two Dots side-by-side colour and symbol example](https://gameaccessibilityguidelines.com/two-dots-colorblind-mode/) |
| Typography | Use a show’s display face for short names and headlines. Give questions, values and button labels clear letterforms, comfortable spacing and enough size to read at a glance. | Condensed decorative type doing the work of a paragraph, or tiny type used to squeeze all instructions onto a phone. | [Android TV typography and illustrated type scale](https://developer.android.com/design/ui/tv/guides/styles/typography) |
| Buttons and hierarchy | Make the primary action obvious for the person holding that device. Give waiting players a clear status. Keep secondary actions accessible and visually quiet. | A player seeing “Choose” during someone else’s turn, or the Host button disappearing below a clipped panel. | [GOV.UK live examples of default and secondary buttons](https://design-system.service.gov.uk/components/button/) |
| TV composition and focus | Check artwork and copy from sofa distance. Keep essential controls within a safe area and show a persistent focus outline as the remote moves. Let image backgrounds reach the edge. | A focus indicator clipped by a card, or an action whose top edge shows but whose name is hidden. | [Amazon Fire TV overscan and focus illustrations](https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines) · [Android TV focus examples](https://developer.android.com/design/ui/tv/guides/styles/focus-system) |
| Transitions and feedback | Use expressive motion for opening a show or celebrating a result. Keep ordinary selection feedback quick. Animate transforms and opacity where practical and keep reduced-motion gameplay complete. | A decorative transition delaying the next answer, or an idle scene repainting continuously. | [IBM Carbon motion demonstrations](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview) · [web.dev animation performance examples](https://web.dev/articles/animations-guide) |

## Places to browse designs

- For game inspiration, filter GameScreenDB by **HUD** to compare what stays visible during play, then by **Tutorial** to compare how the next action is taught. A good Jambaloop exercise is to sketch the same private phone turn in both arrangements and see which one a new player can use first. [GameScreenDB and its category guide](https://gamescreendb.com/about)
- For the shelf, the U.S. Web Design System shows multiple real card layouts with images, headings and actions. Compare how much vertical room each gives its primary button on a narrow screen. [Card examples and guidance](https://designsystem.digital.gov/components/card/)
- Compare those examples with the original Jambaloop results. Each page of the review places a game's shelf tile, TV and phone next to each other. [All 31 games](previews/visual-review-2026-12-03/game-visual-review.pdf) · [TV opening titles](previews/visual-review-2026-12-03/tv-opening-cards.webp)

## Measurements to use when reviewing a change

- W3C sets an AA minimum of **4.5∶1 for ordinary text** and **3∶1 for large text**, subject to the exceptions in the criterion. Check real text on the darkest and lightest parts it can actually cover. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)
- The WCAG 2.2 AA pointer-target minimum is **24 × 24 CSS pixels**, with specified exceptions including spacing. Jambaloop uses a more generous **44 × 44** target for primary phone controls. Measure both the visible bounds and whether another element intercepts the tap. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- Amazon recommends keeping essential Fire TV text and focus inside the inner **90%** of the picture. At 1280 × 720 that means a **64-pixel horizontal and 36-pixel vertical inset** on each side. Browser viewport tests can detect clipping. An actual television and remote are needed to judge overscan and couch-distance legibility. [Amazon Fire TV design guidance](https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines)

## Three checks worth repeating at games night

1. Open the same show on the shelf, TV and phone. Cover its title and see whether its illustration, colours or distinct symbol still identify it.
2. Look away during a turn change. On returning, check whether the TV makes the active player clear and each phone gives that player an accurate next action.
3. Read a long question, a score and the focused button from the farthest seat. Repeat with reduced motion enabled and the sound muted.

## The shared Jambaloop illustration style

The December shelf review compared all 31 covers as they appeared on the 720p TV. Board Race, Rare Find, Fork in the Tracks and Marble Race provide the reference prints. Each uses a single recognisable subject, a dark ink contour, a small area of warm light and directional hatching or dots to describe the material. The wood on the trolley, the metal on the vault and the red playing piece each have a different surface. Broad shapes still read when a tile shrinks beside the selected game.

Carry one recognisable object from the shelf into the room. Relic Riot uses Bramble’s leaf plate and lantern-lit woodland. Colour Circuit carries the dealer’s four suit marks into the Afterglow Printworks. They appear on the registration strip beside the ink rollers, and a stack of trimmed cards is visible on the phone. Keep the action above the shelf’s title area, concentrate TV scenery at the edges and choose a deliberate phone crop. Put the displayed game name and live information in HTML with the show’s existing font and palette. Keep the art free of permanent rules, scores and lettering so one print can serve several screen sizes.

For a visual review, place the selected tile beside two existing shows in the actual launcher. Then inspect the same motif during an ordinary TV turn, in the private phone controls and in the guide film. A printed corner and a clean reading area do more for continuity than putting texture behind every line of text.

[All 31 selected TV shelf cards](previews/relic-illustrated/game-shelf.webp) · [Relic Riot in the shelf, arena and private hand](previews/relic-illustrated/moonmoss-field-guide.webp) · [Colour Circuit’s previous and current sets beside a live Marble Race](previews/relic-illustrated/afterglow-printworks.webp)
