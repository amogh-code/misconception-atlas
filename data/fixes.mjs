// What has been shown to shift an idea. Only studies that were actually read; numbers are theirs.
export const fixes = [
  { ids: ['tops-and-bottoms', 'bottoms-matched-tops-forgotten', 'took-the-bigger-bottom', 'bigger-bottom-is-bigger', 'both-numbers-bigger-is-bigger', 'smallest-gap-is-biggest'], text: 'Catching fractions on a number line cut the error from 18% to 10%. Without it, 17% to 16%.', who: 'Fazio and others 2016, 51 children', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5074569' },
  { ids: ['equals-means-here-comes-the-answer', 'adds-everything-in-sight'], text: 'Practising sums written backwards, like 4 = 2 + 2.', who: 'McNeil and others 2011, 60 children, randomised', url: 'https://ies.ed.gov/ncee/WWC/Study/78771' },
  { ids: ['longer-decimal-is-bigger', 'more-digits-is-bigger', 'shorter-decimal-is-bigger', 'point-is-a-wall', 'decimals-lined-up-right'], text: 'Comparing a wrong answer with a right one beat studying right ones alone.', who: 'Durkin and Rittle-Johnson 2012, 74 children', url: 'https://eric.ed.gov/?id=EJ955374' },
  { ids: ['double-the-side-double-the-area', 'square-units-scale-like-lengths'], text: 'Laying real tiles cut the error from 77% to 8%. Back on paper, it returned to 75%.', who: 'Van Dooren and others 2005, 93 pupils', url: 'https://www.maths.tcd.ie/EMIS/proceedings/PME29/PME29RRPapers/PME29Vol4VanDoorenEtAl.pdf' },
  { ids: ['The Force That Runs Out', 'Needs a Push', 'Steady Push, Steady Speed'], text: 'Predict, then test. The coin toss went from 5% right to over 90%.', who: 'Thornton and Sokoloff', url: 'https://pages.uoregon.edu/sokoloff/FMCE.pdf' },
  { ids: ['The Earth’s Shadow', 'The Dark Side'], text: 'Watching the real Moon and moving a model: 0 to 67% right. A small study.', who: 'Trundle and others 2007, 12 trainee teachers', url: 'https://indico.unina.it/event/73/contributions/1042/attachments/359/634/2007_-_Preservice_Elementary_Teachers_Conceptions_of_Moon_Phases.pdf' },
  { ids: ['They Needed To', 'Stretched Necks', 'Each Animal Evolves'], text: 'One picture book took 5 and 6 year olds from 11% to 54%.', who: 'Kelemen and others 2014', url: 'https://www.bu.edu/cdl/files/2013/11/Kelemen_et_al_NatSelectionStory.pdf' },
  { ids: ['Used-Up Current', 'One Wire Is Enough', 'The First Bulb Gets More'], text: 'Students with a simulated circuit beat students with real wires.', who: 'Finkelstein and others 2005', url: 'https://doaj.org/article/a86a7ac0a72641f2a000e4e2c86e5d61' },
  { ids: ['Eyes Send Rays'], text: 'Saying the wrong idea out loud and knocking it down: 100% right, against 29%. It faded later.', who: 'Winer and others 2002', url: 'https://www.gwern.net/doc/psychology/cognitive-bias/illusion-of-depth/extramission/2002-winer.pdf' },
];
export const fixFor = id => fixes.find(f => f.ids.includes(id));

export const sources = [
  ['The map: Eedi Misconceptions Graph v1.0 by Eedi, CC BY 4.0. Names are theirs. Positions, heights and pins are mine. Eedi does not endorse this.', 'https://huggingface.co/datasets/Eedi/Eedi-Misconceptions-Graph'],
  ['The test: Otero, Druga and Lan, a benchmark for maths misconceptions, MIT licence', 'https://huggingface.co/datasets/nanote/algebra_misconceptions'],
  ['The idea of modelling wrong procedures: Brown and Burton 1978, the BUGGY model', 'https://doi.org/10.1207/s15516709cog0202_4'],
  ['Why naming the wrong idea helps: Schroeder and Kucera 2022, 44 comparisons', 'https://link.springer.com/article/10.1007/s10648-021-09656-z'],
  ['Why it makes you guess first: Crouch and others 2004. Watching a demonstration barely helped. Predicting it first did.', 'https://core.ac.uk/download/76218714.pdf'],
  ['Teachers who know the common wrong answers get bigger gains: Sadler and Sonnert, 9,556 students', 'https://www.aft.org/node/11050'],
  ['Decimals: Steinle and Stacey 2004, over 3,000 students', 'https://merga.net.au/wp-content/uploads/DOCS/common/Uploaded%20files/Annual%20Conference%20Proceedings/2004%20Annual%20Conference%20Proceedings/RP652004%20Steinle%20Stacey.pdf'],
  ['Adding to both sides of a ratio does not fade with age: Hilton and others 2013, 2,127 students', 'https://core.ac.uk/download/16696963.pdf'],
  ['The willow in a pot: Jan Baptist van Helmont, published 1648', 'https://en.wikipedia.org/wiki/Jan_Baptist_van_Helmont'],
  ['Letters: Khand, Hind and Kalam by Indian Type Foundry, Alegreya by Huerta Tipográfica, SIL Open Font Licence', 'https://fonts.google.com/?query=Indian+Type+Foundry'],
];
