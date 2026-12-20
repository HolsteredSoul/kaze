# KAZE • Path of the Fox

[**Play in your browser**](https://holsteredsoul.github.io/kaze/)

Run across the mountains, master the wind dash and free a dragon from three rooftop bindings. Play all four chapters with a keyboard, controller or touch screen.

![KAZE title artwork](art/title.webp)

Open `index.html` locally in Chrome or Edge or use the hosted version above. Press **Enter** to start the journey, or choose **Dragon’s Wake** on the title screen to play the fourth chapter immediately. You can also reach it by clearing Moonlit Summit.

## Movement

| Action | Keyboard | Xbox controller |
| --- | --- | --- |
| Run | A and D or left and right arrows | Tilt the left stick or use the D-pad |
| Jump higher | Hold Space, W, Z or Up | Hold A |
| Wind dash | Release and press jump again in midair | Press A again in the air, or RB on the ground or in the air |
| Cast a wind blade in chapter IV | Tap X or J | Tap X |
| Retry from a lantern | R | Y |
| Pause | Esc or P | Menu |
| Choose / go back in menus | Enter / Esc | A / B |
| Mute and full screen | M and F | Use the corner buttons |

With the game in focus, press a controller button to wake the Xbox prompts. A standard stick gives you fine movement at partial tilt. On a touch display, use the on-screen arrows, the jump button and the blade button. Landscape gives you the most room.

Follow the gold motes. For wide gaps, keep running, jump just before the edge and press jump again near the peak. The second press sends you 192 pixels horizontally over 0.15 seconds. Land or touch a blue crystal to recharge. A blue updraft launches you automatically. A failed attempt leaves an outline of each collected mote so you can follow the same path again.

## Dragon’s Wake

Hold right to run up the glowing pillars. Leap quickly from cracked roofs. In the last two duels a lightning column marks your position. Move sideways as soon as it appears.

Jump over the fire and tap X for each gold diamond once the lock disappears. The blade aims for you and works in the air. Watch for a second wave at the last binding.

For a faster finish, dash right into the oncoming fire just before impact. Stay low by tapping jump twice in quick succession or pressing RB. A successful counter sends the flame back for two points of damage.

After the last binding breaks, race the dragon across the sunrise. Chain four dashes through three blue crystals for the high route. The lower balconies give you another way across.

## Challenges and saves

Collect five consecutive gold motes to summon a fox spirit. At 15 and 30, the fox grows more tails. Pass a mote or die and the streak resets. Collect the whole trail in one streak to earn **Perfect trail**. The spirit never changes your physics.

Chapters I–III have nine optional wind seals. Chapter IV has three required bindings. A direct victory in Dragon’s Wake saves your result and preserves your place in the first three chapters.

Turn on the timer in the pause menu for a speed run, or set the pace to 75% for practice. The run clock counts time spent at the slower pace. A translucent fox can replay your fastest clear of five minutes or less. Toggle it from the pause menu after setting a record.

Use the same browser, profile and file location for consistent progress. The game carries forward chapter progress, settings and bests from earlier releases. Previous ghost paths used different movement and will be replaced when you set new personal bests. Lanterns save your place during the current attempt. If browser storage is blocked, the game is still playable for the session.

## Project

Use `node build.cjs` to create a portable copy at `outputs/KAZE.html`. All twelve images, game code and audio synthesis are embedded. Only the HTML file is needed to play offline.

The hosted game uses GitHub Pages from the root of the main branch. It runs as static HTML, JavaScript and Canvas 2D. Saves stay in the current browser. The online and offline versions have separate save slots.

### Check the game

Run the gameplay checks with Node.js 24 from the project root.

```sh
node tests/route.cjs
node tests/dragon.cjs
node tests/counter.cjs
node tests/ghost.cjs
node build.cjs
```

With Playwright and Chrome installed, run the browser checks against the portable build.

```sh
node tests/browser.cjs outputs/KAZE.html
node tests/input.cjs outputs/KAZE.html
```
