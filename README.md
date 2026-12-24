# Misconception Atlas

**[Get a sum wrong](https://amogh-code.github.io/misconception-atlas/)** and watch where it lands.

![The map on the wall](pictures/found.jpg)

A public map of the wrong ideas students hold. Throw in a wrong answer: it names the idea behind it, shows why the numbers object, and seals its guess at your next mistake in an envelope before you make it. Pull the cord and the map changes to science. Every idea you find gets a flag, and you can keep the map as a picture.

[Home](https://amogh-code.github.io/misconception-atlas/) · [What it does](https://amogh-code.github.io/misconception-atlas/product.html) · [Why it exists, and what it can't do](https://amogh-code.github.io/misconception-atlas/about.html) · [How it's made](https://amogh-code.github.io/misconception-atlas/made.html) · [Straight to the map](https://amogh-code.github.io/misconception-atlas/play.html)

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

## The engine

`engine/` is plain JavaScript with no dependencies, no language model and no server.

- **A mind** is a set of wrong turns, such as "add the tops, add the bottoms". There are 142, in `engine/rules.js`.
- **Working a sum** means running it through one mind. The arithmetic is exact, so every wrong answer has a full trail of working.
- **Finding the idea** means running every mind, alone and in pairs, and keeping those that end up at the answer you gave. Bayes' rule ranks them, against the chance of a plain slip.
- **Reading your mind** picks a new sum where the top suspects would answer differently, and writes down what yours would say.

```
node tools/ask.mjs "1/2 + 1/3 = 2/5"
```

## How good is it

| Check | Result |
|---|---|
| Published benchmark, 67 wrong answers that fit on one line, first try | same idea as the authors on 35 |
| The same 67 after teaching it the gaps they showed up | 51, and it named some idea on 53 |
| 374 simulated students, each with one wrong idea | 360 named first, the rest are true ties |
| 4,000 random sums | all worked correctly |

The first line is the fair one. The second was scored on the questions it learned from. The page has not been tried with real students.

```
npm test
npm run bench
```

## The map

The land is made from the 8,117 ideas in the Eedi Misconceptions Graph. Names that share rare words are placed near each other, crowded places rise, and simulated rain cuts the valleys and rivers. To rebuild it, download the two CSV files from Eedi into a folder and run:

```
node tools/chart/maths.mjs path/to/folder
node tools/chart/science.mjs
```

The science sheet is 75 ideas written by hand in `data/science.mjs`, each with its study where one was read.

## Run it

```
npm run serve
```

Then open http://localhost:8080. There is nothing to build.

| Page | What it is |
|---|---|
| `index.html` | Home |
| `product.html` | The problem, what you do, what you leave with |
| `about.html` | Why it exists, our take, what it can't do |
| `made.html` | The engine as a class of 142, the data, the outside test marked live, what each choice cost |
| `play.html` | The map |

A link can open one place on the map: `play.html#science`, `#wall`, `#lines`, `#pile`, `#my-sum`, or a sum such as `play.html#52-38=26`.

With Playwright installed, `node test/pages.mjs` tries every control on every page at six sizes, and `node tools/pictures.mjs` plays the map and takes the screenshots again.

On a laptop: number keys throw, Enter goes on, S swaps the map, F fills the screen, M keeps your map, and arrow keys step between ideas once the map has focus.

## Licences

Code: MIT. Maths idea names and groups: Eedi Misconceptions Graph v1.0, CC BY 4.0, changed by being placed on a map; Eedi does not endorse this. Benchmark items: MIT. Fonts: SIL Open Font Licence. Details in [LICENSE](LICENSE).
