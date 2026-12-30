import type { Level } from "@/lib/constants";
import { universityQuizzes } from "./seed-university";

/**
 * The starter question bank: practice questions written for this site.
 * They are not copied from any examination body's papers.
 * Each question is [topic, question, options, index of the answer, explanation].
 */
type SeedQuestion = [string, string, string[], number, string];
export type SeedQuiz = { slug: string; title: string; subject: string; track: Level | "all"; questions: SeedQuestion[] };

const r = String.raw;

const schoolQuizzes: SeedQuiz[] = [
  {
    slug: "maths-core-1",
    title: "Core skills: algebra to statistics",
    subject: "Mathematics",
    track: "school",
    questions: [
      ["Quadratic equations", r`Find the roots of $x^2 - 5x + 6 = 0$.`, ["1 and 6", "2 and 3", "-2 and -3", "-1 and 6"], 1, r`Two numbers that multiply to 6 and add to 5 are 2 and 3, so $(x-2)(x-3)=0$.`],
      ["Logarithms", r`Evaluate $\log_2 32$.`, ["4", "16", "5", "6"], 2, r`$2^5 = 32$, so $\log_2 32 = 5$.`],
      ["Sequences", "The first term of an arithmetic progression is 3 and the common difference is 4. What is the 10th term?", ["39", "43", "40", "36"], 0, r`$T_n = a + (n-1)d = 3 + 9 \times 4 = 39$. Remember to multiply $d$ by $n-1$, not $n$.`],
      ["Probability", "A bag holds 5 red and 3 blue balls. One ball is picked at random. What is the probability that it is blue?", [r`$\frac{3}{5}$`, r`$\frac{5}{8}$`, r`$\frac{1}{3}$`, r`$\frac{3}{8}$`], 3, r`There are 8 balls in total and 3 are blue, so the probability is $\frac{3}{8}$. $\frac{3}{5}$ compares blue with red instead of with the total.`],
      ["Number bases", r`Convert $1011_2$ to base ten.`, ["9", "11", "13", "10"], 1, r`$1(8) + 0(4) + 1(2) + 1(1) = 11$.`],
      ["Trigonometry", r`If $\sin\theta = \frac{3}{5}$ and $\theta$ is acute, find $\cos\theta$.`, [r`$\frac{5}{4}$`, r`$\frac{3}{4}$`, r`$\frac{4}{5}$`, r`$\frac{5}{3}$`], 2, r`Opposite 3 and hypotenuse 5 give adjacent $\sqrt{25-9} = 4$, so $\cos\theta = \frac{4}{5}$.`],
      ["Statistics", "Find the median of 7, 3, 9, 5, 11.", ["7", "9", "5", "35"], 0, "In order: 3, 5, 7, 9, 11. The middle value is 7. Always arrange the data first."],
      ["Differentiation", r`Differentiate $y = 3x^2 - 4x + 1$ with respect to $x$.`, [r`$6x + 1$`, r`$3x - 4$`, r`$6x^2 - 4$`, r`$6x - 4$`], 3, r`Multiply by the power and reduce it by one: $3x^2 \to 6x$, $-4x \to -4$, and a constant becomes 0.`],
    ],
  },
  {
    slug: "english-core-1",
    title: "Use of English: concord, words and meaning",
    subject: "English Language",
    track: "school",
    questions: [
      ["Concord", "Choose the option that completes the sentence: *Neither the teacher nor the students ___ aware of the change.*", ["was", "were", "is", "has been"], 1, "With *neither... nor*, the verb agrees with the nearer subject. *Students* is plural, so *were* is correct."],
      ["Synonyms", "Choose the word nearest in meaning to *candid*.", ["frank", "secretive", "sweet", "careless"], 0, "*Candid* means open and honest, which is what *frank* means."],
      ["Antonyms", "Choose the word opposite in meaning to *scarce*.", ["rare", "costly", "abundant", "hidden"], 2, "*Scarce* means in short supply. *Abundant* means available in large amounts."],
      ["Prepositions", "Choose the option that completes the sentence: *She is good ___ solving puzzles.*", ["in", "with", "for", "at"], 3, "The standard expression for ability is *good at* something."],
      ["Idioms", "*The committee decided to burn its bridges.* This means that the committee", ["destroyed public property", "made it impossible to go back", "ended a quarrel", "saved money"], 1, "To burn your bridges is to act in a way that leaves no way of returning to an earlier position."],
      ["Reported speech", "Change to reported speech: *\"I am tired,\" Ada said.*", ["Ada said that I am tired.", "Ada said that she is been tired.", "Ada said that she was tired.", "Ada said that she were tired."], 2, "The pronoun changes from *I* to *she*, and the present tense *am* moves back to the past tense *was*."],
      ["Spelling", "Which word is spelt correctly?", ["accommodation", "accomodation", "acommodation", "acomodation"], 0, "*Accommodation* has a double c and a double m."],
      ["Tenses", "Choose the option that completes the sentence: *By the time we arrived, the film ___.*", ["has started", "starts", "was start", "had started"], 3, "The past perfect *had started* shows that one past action happened before another."],
    ],
  },
  {
    slug: "physics-core-1",
    title: "Motion, energy, waves and circuits",
    subject: "Physics",
    track: "school",
    questions: [
      ["Motion", r`A car starts from rest and accelerates at $2\ \text{m/s}^2$ for 5 s. What is its final speed?`, ["2.5 m/s", "7 m/s", "10 m/s", "25 m/s"], 2, r`$v = u + at = 0 + 2 \times 5 = 10\ \text{m/s}$. The distance covered is 25 m, which is where option D comes from.`],
      ["Electricity", r`A current of 2 A flows through a $6\ \Omega$ resistor. What is the potential difference across it?`, ["12 V", "3 V", "8 V", "24 V"], 0, r`By Ohm's law, $V = IR = 2 \times 6 = 12\ \text{V}$.`],
      ["Waves", "A wave has a frequency of 50 Hz and a wavelength of 4 m. What is its speed?", ["12.5 m/s", "54 m/s", "46 m/s", "200 m/s"], 3, r`$v = f\lambda = 50 \times 4 = 200\ \text{m/s}$.`],
      ["Quantities", "Which of these is a vector quantity?", ["speed", "displacement", "mass", "energy"], 1, "Displacement has both size and direction. The other three have size only."],
      ["Energy", r`A 2 kg object is lifted through 5 m. Taking $g = 10\ \text{m/s}^2$, find the gain in potential energy.`, ["10 J", "20 J", "100 J", "50 J"], 2, r`$E_p = mgh = 2 \times 10 \times 5 = 100\ \text{J}$.`],
      ["Heat", "Heat from the Sun reaches the Earth by", ["radiation", "conduction", "convection", "evaporation"], 0, "Space is almost empty. Radiation is the only method of heat transfer that needs no material medium."],
      ["Optics", "Light travelling from air into glass at an angle to the normal", ["speeds up and bends away from the normal", "keeps its speed", "is totally reflected", "slows down and bends towards the normal"], 3, "Glass is optically denser than air, so light slows down and bends towards the normal."],
      ["Radioactivity", "A radioactive sample has a half-life of 3 days. What fraction remains after 9 days?", [r`$\frac{1}{3}$`, r`$\frac{1}{8}$`, r`$\frac{1}{9}$`, r`$\frac{1}{6}$`], 1, r`9 days is 3 half-lives, so $\left(\frac{1}{2}\right)^3 = \frac{1}{8}$ remains.`],
    ],
  },
  {
    slug: "chemistry-core-1",
    title: "Atoms, moles, acids and organic basics",
    subject: "Chemistry",
    track: "school",
    questions: [
      ["Atomic structure", r`How many neutrons are in an atom of $^{23}_{11}\text{Na}$?`, ["11", "12", "23", "34"], 1, "Neutrons = mass number − atomic number = 23 − 11 = 12."],
      ["The mole", r`How many moles are in 36 g of water? ($\text{H} = 1, \text{O} = 16$)`, ["0.5", "1", "18", "2"], 3, r`The molar mass of $\text{H}_2\text{O}$ is 18 g/mol, so $\frac{36}{18} = 2$ moles.`],
      ["Acids and bases", "A solution with a pH of 3 is", ["acidic", "neutral", "weakly basic", "strongly basic"], 0, "Any pH below 7 is acidic at room temperature."],
      ["Organic chemistry", "Which formula represents an alkene?", [r`$\text{C}_2\text{H}_6$`, r`$\text{C}_3\text{H}_8$`, r`$\text{C}_2\text{H}_4$`, r`$\text{CH}_4$`], 2, r`Alkenes follow $\text{C}_n\text{H}_{2n}$. Ethene, $\text{C}_2\text{H}_4$, fits. The others are alkanes, $\text{C}_n\text{H}_{2n+2}$.`],
      ["Bonding", "The bond in sodium chloride forms when", ["electrons are shared equally", "sodium gives an electron to chlorine", "chlorine gives an electron to sodium", "protons move between the atoms"], 1, "Sodium loses one electron and chlorine gains it. The resulting oppositely charged ions attract, which is ionic bonding."],
      ["Redox", "In a redox reaction, oxidation is the", ["loss of electrons", "gain of electrons", "gain of protons", "loss of neutrons"], 0, "Remember OIL RIG: Oxidation Is Loss, Reduction Is Gain of electrons."],
      ["Gas laws", "At constant temperature, the pressure on a gas is doubled. Its volume", ["doubles", "stays the same", "becomes four times as large", "is halved"], 3, r`Boyle's law says $PV$ is constant at a fixed temperature, so doubling $P$ halves $V$.`],
      ["Periodic table", "Elements in the same group of the periodic table have the same number of", ["neutrons", "electron shells", "valence electrons", "protons"], 2, "The number of outer (valence) electrons decides the group, which is why members of a group react in similar ways."],
    ],
  },
  {
    slug: "biology-core-1",
    title: "Cells, inheritance and living systems",
    subject: "Biology",
    track: "school",
    questions: [
      ["Cells", "Which organelle is the main site of aerobic respiration?", ["ribosome", "nucleus", "mitochondrion", "vacuole"], 2, "The mitochondrion releases energy from food as ATP, using oxygen."],
      ["Photosynthesis", "Which gas is given out by green plants during photosynthesis?", ["oxygen", "carbon dioxide", "nitrogen", "hydrogen"], 0, "Plants take in carbon dioxide and water and release oxygen, which comes from the splitting of water."],
      ["Genetics", "Two parents are both of genotype AS. What is the chance that a child has genotype SS?", ["0%", "50%", "75%", "25%"], 3, "AS × AS gives AA, AS, AS and SS. One outcome in four is SS, which is 25% for each child."],
      ["Circulation", "Which blood vessel carries oxygen-rich blood from the lungs to the heart?", ["pulmonary artery", "pulmonary vein", "vena cava", "aorta"], 1, "The pulmonary vein is the only vein in an adult that carries oxygen-rich blood. Veins are named for carrying blood towards the heart."],
      ["Ecology", "In the food chain grass → grasshopper → toad → snake, the toad is a", ["producer", "primary consumer", "secondary consumer", "decomposer"], 2, "Grass is the producer and the grasshopper is the primary consumer, so the toad is the secondary consumer."],
      ["Nutrition", "A lack of vitamin C causes", ["scurvy", "rickets", "night blindness", "goitre"], 0, "Rickets comes from a lack of vitamin D, night blindness from vitamin A and goitre from iodine."],
      ["Transport", "The movement of water through a partially permeable membrane from a dilute to a concentrated solution is", ["diffusion of gases", "transpiration", "active transport", "osmosis"], 3, "Osmosis is the special case of diffusion for water through a partially permeable membrane. It needs no energy from the cell."],
      ["Excretion", "The functional unit of the kidney is the", ["neurone", "nephron", "alveolus", "villus"], 1, "Each kidney has around a million nephrons, which filter blood and form urine."],
    ],
  },
  {
    slug: "economics-core-1",
    title: "Demand, supply, markets and money",
    subject: "Economics",
    track: "school",
    questions: [
      ["Basic concepts", "The value of the next best alternative that is given up is the", ["money cost", "opportunity cost", "fixed cost", "sunk cost"], 1, "Every choice under scarcity gives something up. The best thing given up is the opportunity cost."],
      ["Demand", "All else being equal, a rise in the price of a normal good leads to", ["a rise in quantity demanded", "a shift of the demand curve to the right", "no change", "a fall in quantity demanded"], 3, "A change in the good's own price moves you along the demand curve. It does not shift the curve."],
      ["Elasticity", "The price of a good rises by 10% and quantity demanded falls by 20%. Demand is", ["elastic", "inelastic", "unitary", "perfectly inelastic"], 0, r`Elasticity is $\frac{20\%}{10\%} = 2$. A value above 1 means demand is elastic.`],
      ["Market structures", "A market with only one seller and no close substitutes is", ["an oligopoly", "perfect competition", "a monopoly", "a duopoly"], 2, "A monopoly has one seller. A duopoly has two and an oligopoly has a few."],
      ["Money", "Which of these is **not** a function of money?", ["medium of exchange", "store of value", "unit of account", "creation of raw materials"], 3, "Money is a medium of exchange, a store of value, a unit of account and a standard of deferred payment."],
      ["Production", "The reward for land as a factor of production is", ["rent", "wages", "interest", "profit"], 0, "Land earns rent, labour earns wages, capital earns interest and the entrepreneur earns profit."],
      ["Public finance", "A tax that takes a larger percentage of income as income rises is", ["regressive", "progressive", "proportional", "indirect"], 1, "Progressive taxes rise with income. A proportional tax takes the same percentage from everyone."],
      ["Inflation", "A steady rise in the general price level is called", ["deflation", "devaluation", "inflation", "recession"], 2, "Inflation reduces what each unit of money can buy. Devaluation is a cut in the exchange value of a currency."],
    ],
  },
  {
    slug: "government-core-1",
    title: "Constitutions, institutions and Nigeria",
    subject: "Government",
    track: "school",
    questions: [
      ["Arms of government", "The arm of government that makes laws is the", ["executive", "judiciary", "civil service", "legislature"], 3, "The legislature makes laws, the executive carries them out and the judiciary interprets them."],
      ["Nigerian history", "Nigeria became independent in", ["1957", "1960", "1963", "1966"], 1, "Independence came on 1 October 1960. Nigeria became a republic in 1963."],
      ["Nigerian history", "The Northern and Southern Protectorates of Nigeria were amalgamated in", ["1914", "1900", "1922", "1946"], 0, "Lord Lugard carried out the amalgamation in 1914."],
      ["Constitutions", "A constitution that can only be changed by a special procedure is", ["flexible", "unwritten", "rigid", "unitary"], 2, "A rigid constitution needs more than an ordinary law to change it, for example a two-thirds majority."],
      ["Systems of government", "A system that shares powers between a central government and component units is", ["unitary", "federal", "confederal", "monarchical"], 1, "In a federation, the constitution divides powers between the centre and the states."],
      ["Principles", "The idea that everyone is equal before the law is part of the", ["separation of powers", "doctrine of sovereignty", "rule of law", "theory of delegation"], 2, "The rule of law, associated with A. V. Dicey, includes the supremacy of the law and equality before it."],
      ["Principles", "Checks and balances exist mainly to", ["stop one arm from abusing its power", "speed up elections", "remove the judiciary", "unite political parties"], 0, "Each arm has some power to limit the others, such as a veto or judicial review."],
      ["International relations", "ECOWAS was founded in", ["1960", "1963", "1999", "1975"], 3, "The Treaty of Lagos set up ECOWAS in May 1975. The OAU was founded in 1963."],
    ],
  },
  {
    slug: "study-skills-1",
    title: "Exam and study skills",
    subject: "Study Skills",
    track: "all",
    questions: [
      ["Revision", "Which revision method usually leads to the best long-term memory?", ["reading the notes again and again", "highlighting most of the page", "testing yourself from memory", "copying out the textbook"], 2, "Recalling an answer strengthens memory more than seeing it again. This is called the testing effect."],
      ["Planning", "You have 6 hours to study one topic. Which plan usually works best?", ["six 1-hour sessions over two weeks", "one 6-hour session the night before", "two 3-hour sessions in one day", "one 6-hour session two weeks before"], 0, "Spreading sessions out gives you time to forget a little and recall again, which makes the learning last."],
      ["In the exam", "An objective test has 60 questions and lasts 90 minutes. What is the average time per question?", ["1 minute", "1.5 minutes", "2 minutes", "45 seconds"], 1, r`$\frac{90}{60} = 1.5$ minutes. Move on from a hard question and return to it later.`],
      ["In the exam", "A test has no penalty for wrong answers and time is nearly up. You should", ["leave blanks", "change your earlier answers", "hand in early", "answer every remaining question"], 3, "A blank scores nothing. With four options and no penalty, a guess has a one in four chance."],
      ["Past questions", "What is the best first step with a past question paper?", ["read the answers", "try it without notes", "memorise the letters of the answers", "count the questions"], 1, "Trying first shows you what you do not know yet. Reading the answers first makes the paper feel easier than it is."],
      ["Mistakes", "You got a question wrong in practice. The most useful next step is to", ["skip that topic", "repeat the test at once", "find out why, then try again in a few days", "lower your target"], 2, "Finding the cause fixes the gap. Trying again after a few days checks that the fix has lasted."],
      ["Focus", "While you study, your phone is best kept", ["out of reach", "face down on the desk", "in your hand", "open on a chat"], 0, "Keeping it out of reach removes the pull to check it, so you do not have to keep resisting."],
      ["Group study", "In a study group, who often learns the most from an explanation?", ["the quietest person", "the person who arrives last", "nobody", "the person explaining"], 3, "Explaining makes you organise ideas and shows you your own gaps, so take turns."],
    ],
  },
];

export const seedQuizzes: SeedQuiz[] = [...schoolQuizzes, ...universityQuizzes];
