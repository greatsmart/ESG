import type { SeedQuiz } from "./seed-content";

const r = String.raw;

/** First-year university sets, written for this site in the same shape as the secondary ones. */
export const universityQuizzes: SeedQuiz[] = [
  {
    slug: "uni-maths-1", title: "Limits, calculus, matrices and series", subject: "Mathematics", track: "university",
    questions: [
      ["Limits", r`Evaluate $\lim_{x \to 3} \frac{x^2 - 9}{x - 3}$.`, ["0", "3", "6", "The limit does not exist"], 2, r`Factorise the top: $\frac{(x-3)(x+3)}{x-3} = x + 3$, which tends to 6. Putting $x = 3$ in first gives $\frac{0}{0}$, which means simplify, not that there is no limit.`],
      ["Differentiation", r`Differentiate $y = xe^x$ with respect to $x$.`, [r`$(1 + x)e^x$`, r`$e^x$`, r`$xe^x$`, r`$x^2e^{x-1}$`], 0, r`Use the product rule: $\frac{dy}{dx} = 1 \cdot e^x + x \cdot e^x = (1 + x)e^x$.`],
      ["Integration", r`Evaluate $\int_0^1 3x^2 \, dx$.`, ["3", "6", r`$\frac{1}{3}$`, "1"], 3, r`$\int 3x^2\,dx = x^3$, and $1^3 - 0^3 = 1$.`],
      ["Sets", r`If $n(A) = 12$, $n(B) = 9$ and $n(A \cap B) = 4$, find $n(A \cup B)$.`, ["21", "17", "25", "13"], 1, r`$n(A \cup B) = 12 + 9 - 4 = 17$. The 4 shared members would otherwise be counted twice.`],
      ["Binomial theorem", r`What is the coefficient of $x^2$ in the expansion of $(1 + x)^6$?`, ["6", "12", "15", "30"], 2, r`The coefficient is $\binom{6}{2} = \frac{6 \times 5}{2} = 15$.`],
      ["Complex numbers", r`Find the modulus of $3 - 4i$.`, ["5", "-1", "7", "25"], 0, r`$|3 - 4i| = \sqrt{3^2 + (-4)^2} = \sqrt{25} = 5$.`],
      ["Matrices", r`Find the determinant of $\begin{pmatrix} 2 & 3 \\ 1 & 4 \end{pmatrix}$.`, ["11", "8", "-5", "5"], 3, r`For a 2 by 2 matrix the determinant is $ad - bc = 2(4) - 3(1) = 5$.`],
      ["Series", r`Find the sum to infinity of $1 + \frac{1}{2} + \frac{1}{4} + \frac{1}{8} + \dots$`, [r`$\frac{3}{2}$`, "2", "4", "It has no finite sum"], 1, r`This is a geometric series with $a = 1$ and $r = \frac{1}{2}$, so $S = \frac{a}{1 - r} = 2$.`],
    ],
  },
  {
    slug: "uni-computing-1", title: "Number systems, data structures and logic", subject: "Computer Science", track: "university",
    questions: [
      ["Number systems", "Convert the hexadecimal number 2A to base ten.", ["26", "42", "32", "210"], 1, r`In hexadecimal, A is 10, so $2 \times 16 + 10 = 42$.`],
      ["Memory", "Which of these loses its contents when the power goes off?", ["ROM", "A hard disk", "Flash memory", "RAM"], 3, "RAM is volatile. The other three keep their contents without power."],
      ["Data structures", "A stack removes items in which order?", ["Last in, first out", "First in, first out", "Smallest first", "Random order"], 0, "A stack works from the top only, so the newest item leaves first. A queue is first in, first out."],
      ["Algorithms", r`What is the worst-case running time of binary search on a sorted list of $n$ items?`, [r`$O(n)$`, r`$O(1)$`, r`$O(\log n)$`, r`$O(n \log n)$`], 2, r`Each comparison halves what is left to search, so about $\log_2 n$ steps are enough.`],
      ["Databases", "In a relational database, a foreign key", ["encrypts a table", "refers to a key in another table", "must be unique in its own table", "sorts the rows"], 1, "A foreign key links a row to a row in another table. It can repeat, for example when many orders belong to one customer."],
      ["Boolean logic", r`$\overline{A \cdot B}$ (NOT of A AND B) is the same as`, [r`$\overline{A} \cdot \overline{B}$`, r`$A + B$`, r`$A \cdot \overline{B}$`, r`$\overline{A} + \overline{B}$`], 3, "This is De Morgan's law: the NOT goes to each part, and AND becomes OR."],
      ["Operating systems", "Which of these is a job of the operating system?", ["Sharing the processor between running programs", "Writing essays", "Designing web pages", "Editing photographs"], 0, "The operating system manages the processor, memory, files and devices. The others are done by application programs."],
      ["Programming", "What does a compiler do?", ["Runs a program one line at a time from the source", "Finds every logical error", "Translates source code into a lower-level form before it runs", "Stores a program in the cloud"], 2, "A compiler translates the whole program first. An interpreter works through the source as it runs. Neither can find every logical error."],
    ],
  },
  {
    slug: "uni-gst-1", title: "Academic writing, reading and logic", subject: "General Studies (GST)", track: "university",
    questions: [
      ["Paragraphs", "The sentence that states the main idea of a paragraph is the", ["topic sentence", "thesis defence", "footnote", "transition"], 0, "The topic sentence gives the main idea. The other sentences support or explain it."],
      ["Academic honesty", "Using another writer's ideas in your own words without naming the source is", ["acceptable, because the words are yours", "fair summary", "plagiarism", "a direct quotation"], 2, "Changing the words does not change who owns the idea. A paraphrase still needs a reference."],
      ["Fallacies", "\"Do not listen to her point about fees. She failed a course last year.\" This argument is an example of", ["a valid deduction", "an attack on the person", "a false choice", "circular reasoning"], 1, "It attacks the speaker instead of answering what she said. This is called *ad hominem*."],
      ["Deduction", "All members pay dues. Bisi is a member. Which conclusion must follow?", ["Everyone who pays dues is a member.", "Bisi likes the club.", "Only Bisi pays dues.", "Bisi pays dues."], 3, "What is true of all members is true of Bisi. The first option turns the rule round, which does not follow."],
      ["Reading skills", "Moving quickly through a text to find one date is called", ["scanning", "skimming", "intensive reading", "proofreading"], 0, "Scanning looks for one particular detail. Skimming gets the general idea."],
      ["Word meaning", "The feelings or associations a word carries, beyond its dictionary meaning, are its", ["denotation", "syntax", "connotation", "etymology"], 2, "*Slim* and *skinny* have a similar denotation but different connotations."],
      ["Research sources", "Which of these is a primary source for a study of student life in 1975?", ["A textbook chapter written in 2020", "A diary kept by a student in 1975", "A review of that textbook", "An encyclopaedia article"], 1, "A primary source comes directly from the time or people being studied. The others interpret or summarise it later."],
      ["Referencing", "In APA style, entries in the reference list are arranged", ["in the order they appear in the essay", "by date, newest first", "by length", "alphabetically by the first author's surname"], 3, "APA lists references alphabetically by surname. Numbered styles such as Vancouver follow the order of appearance."],
    ],
  },
  {
    slug: "uni-economics-1", title: "Micro and macroeconomics, first year", subject: "Economics", track: "university",
    questions: [
      ["Elasticity", "Price rises by 10% and quantity demanded falls by 20%. In size, the price elasticity of demand is", ["0.5, inelastic", "2, elastic", "10, elastic", "1, unit elastic"], 1, r`$\frac{20\%}{10\%} = 2$. A value above 1 means demand is elastic.`],
      ["Theory of the firm", "A firm maximises profit at the output where", ["total revenue is highest", "average cost is lowest", "price equals average cost", "marginal revenue equals marginal cost, with marginal cost rising"], 3, "Below that output, one more unit adds more to revenue than to cost. Above it, the unit costs more than it brings in."],
      ["National income", "Using the expenditure method, GDP equals", [r`$C + I + G + (X - M)$`, r`$C + S + T$`, r`$C + I + G + (M - X)$`, "wages plus taxes"], 0, "Add consumption, investment, government spending and net exports, which are exports minus imports."],
      ["Multiplier", "In a simple closed economy with no taxes, the marginal propensity to consume is 0.8. The multiplier is", ["0.2", "1.25", "5", "8"], 2, r`$\frac{1}{1 - \text{MPC}} = \frac{1}{0.2} = 5$.`],
      ["Market structure", "A firm in perfect competition", ["sets any price it likes", "takes the market price as given", "sells a unique product", "is protected from new firms"], 1, "Each firm is too small to affect the price, products are identical, and firms can enter and leave freely."],
      ["Production", "Adding more workers to a fixed amount of land eventually makes each extra worker add less output. This is", ["economies of scale", "inflation", "the paradox of thrift", "diminishing marginal returns"], 3, "It happens in the short run, when at least one factor is fixed. Economies of scale are about changing all factors."],
      ["Opportunity cost", "Tolu gives up a ₦20,000 job to attend a free ₦5,000 workshop. The opportunity cost of attending is", ["₦20,000", "₦5,000", "₦25,000", "nothing, because it is free"], 0, "Opportunity cost is the value of the best alternative given up, which is the job."],
      ["Monetary policy", "To reduce inflation, a central bank would most likely", ["print more money", "lower its interest rate", "raise its interest rate", "lower reserve requirements"], 2, "Higher interest rates make borrowing dearer and slow spending. The other three add to spending."],
    ],
  },
  {
    slug: "uni-accounting-1", title: "Double entry, statements and depreciation", subject: "Accounting", track: "university",
    questions: [
      ["Accounting equation", "A business has assets of ₦800,000 and liabilities of ₦300,000. Its capital is", ["₦1,100,000", "₦300,000", "₦500,000", "₦800,000"], 2, "Capital = assets − liabilities = ₦800,000 − ₦300,000 = ₦500,000."],
      ["Double entry", "Goods for resale are bought on credit from Ade. Using a purchases account, the entry is", ["debit purchases, credit Ade", "debit Ade, credit purchases", "debit cash, credit purchases", "debit purchases, credit cash"], 0, "Purchases increase, so debit them. The business now owes Ade, so credit his account. No cash has moved."],
      ["Depreciation", "A machine costs ₦1,000,000, should last 5 years and will then be worth ₦100,000. Straight-line depreciation each year is", ["₦200,000", "₦220,000", "₦100,000", "₦180,000"], 3, r`$\frac{1{,}000{,}000 - 100{,}000}{5} = 180{,}000$. Take off the value at the end before dividing.`],
      ["Gross profit", "Sales ₦900,000, opening stock ₦100,000, purchases ₦600,000, closing stock ₦150,000. Gross profit is", ["₦300,000", "₦350,000", "₦200,000", "₦550,000"], 1, "Cost of sales = 100,000 + 600,000 − 150,000 = ₦550,000. Gross profit = 900,000 − 550,000 = ₦350,000."],
      ["Accruals", "December's electricity is unpaid when the accounts close on 31 December. It should be", ["left until it is paid", "recorded as income", "charged as a December expense and shown as a liability", "taken from capital directly"], 2, "Under the accruals concept, an expense belongs to the period that used it, whenever the cash is paid."],
      ["Ratios", "Current assets are ₦400,000 and current liabilities are ₦200,000. The current ratio is", ["2 : 1", "1 : 2", "4 : 1", "1 : 1"], 0, r`$\frac{400{,}000}{200{,}000} = 2$, so the business has ₦2 of current assets for each ₦1 it owes soon.`],
      ["Trial balance", "Which error does a trial balance not reveal?", ["A debit entry with no credit entry", "One side of an account added wrongly", "A balance listed on the wrong side", "A sale left out of the books completely"], 3, "If a transaction is left out completely, both the debit and the credit are missing, so the totals still agree."],
      ["Bank reconciliation", "A cheque is recorded in the cash book but the bank has not paid it yet. It is", ["a dishonoured cheque", "an unpresented cheque", "a standing order", "a bank charge"], 1, "The cash book already shows the payment, but the bank statement does not, so the bank's balance looks higher until it is presented."],
    ],
  },
  {
    slug: "uni-health-1", title: "Anatomy and physiology basics", subject: "Medicine and Nursing", track: "university",
    questions: [
      ["Heart", "The normal pacemaker of the heart is the", ["mitral valve", "atrioventricular node", "bundle of His", "sinoatrial node"], 3, "The sinoatrial node in the right atrium fires fastest, so it sets the rate. The impulse then passes through the atrioventricular node."],
      ["Kidney", "The functional unit of the kidney is the", ["nephron", "neuron", "alveolus", "ureter"], 0, "Each nephron filters blood and adjusts the filtrate to form urine."],
      ["Endocrine system", "Insulin is made by the", ["alpha cells of the pancreas", "liver", "beta cells of the pancreas", "adrenal glands"], 2, "Beta cells in the islets of the pancreas make insulin, which lowers blood glucose. Alpha cells make glucagon, which raises it."],
      ["Blood vessels", "In an adult, which artery carries blood that is low in oxygen?", ["The aorta", "The pulmonary artery", "The renal artery", "The carotid artery"], 1, "Arteries carry blood away from the heart. The pulmonary artery takes it to the lungs to collect oxygen."],
      ["Breathing", "Gas exchange in the lungs takes place mainly in the", ["trachea", "bronchi", "larynx", "alveoli"], 3, "Alveoli have very thin walls, a large surface area and a rich blood supply."],
      ["Vital signs", "The usual resting heart rate of a healthy adult is", ["60 to 100 beats a minute", "20 to 40 beats a minute", "120 to 160 beats a minute", "160 to 200 beats a minute"], 0, "The accepted adult range is 60 to 100. Trained athletes can be lower, and newborn babies are much faster."],
      ["Blood", "Mature human red blood cells have no", ["membrane", "haemoglobin", "nucleus", "shape"], 2, "They lose the nucleus as they mature, which leaves more room for haemoglobin."],
      ["Blood groups", "In an emergency, red cells from which group can usually be given when the patient's group is unknown?", ["AB positive", "O negative", "A positive", "B negative"], 1, "O negative cells carry no A, B or RhD antigens, so they are the least likely to cause a reaction. Blood is still matched whenever there is time."],
    ],
  },
  {
    slug: "uni-physics-1", title: "Mechanics, heat and electricity, first year", subject: "Physics", track: "university",
    questions: [
      ["Dimensions", "The dimensions of force are", [r`$MLT^{-2}$`, r`$MLT^{-1}$`, r`$ML^2T^{-2}$`, r`$MT^{-2}$`], 0, r`Force = mass × acceleration, so $M \times LT^{-2}$. $ML^2T^{-2}$ is energy.`],
      ["Projectiles", "Ignoring air resistance, at the highest point of a projectile's path", ["its acceleration is zero", "its horizontal velocity is zero", "its vertical velocity is zero", "it has no weight"], 2, "It stops rising for an instant, so the vertical velocity is zero. Gravity still acts, and the horizontal velocity does not change."],
      ["Momentum", "A 2 kg trolley moving at 3 m/s hits a 1 kg trolley at rest and they stick together. Their speed is", ["3 m/s", "1 m/s", "6 m/s", "2 m/s"], 3, r`Momentum is conserved: $2 \times 3 = (2 + 1)v$, so $v = 2\ \text{m/s}$.`],
      ["Work", "A bag is carried across a level floor at a steady speed. The work done on it by the upward force holding it is", ["equal to its weight", "zero", "always positive", "negative"], 1, r`$W = Fd\cos\theta$. The force is upwards and the movement is sideways, so $\theta = 90^\circ$ and the work is zero.`],
      ["Oscillations", "For small swings, if the length of a simple pendulum is made 4 times as long, its period", ["halves", "stays the same", "doubles", "becomes 4 times as long"], 2, r`$T = 2\pi\sqrt{\frac{l}{g}}$, and $\sqrt{4} = 2$.`],
      ["Capacitors", r`Capacitors of $3\ \mu\text{F}$ and $6\ \mu\text{F}$ are joined in series. The combined capacitance is`, [r`$2\ \mu\text{F}$`, r`$9\ \mu\text{F}$`, r`$4.5\ \mu\text{F}$`, r`$18\ \mu\text{F}$`], 0, r`In series, $\frac{1}{C} = \frac{1}{3} + \frac{1}{6} = \frac{1}{2}$, so $C = 2\ \mu\text{F}$. Capacitors add directly only in parallel.`],
      ["Thermodynamics", "A gas takes in 500 J of heat and does 200 J of work. Its internal energy", ["falls by 300 J", "rises by 700 J", "does not change", "rises by 300 J"], 3, r`By the first law, $\Delta U = Q - W = 500 - 200 = 300\ \text{J}$.`],
      ["Gases", "An ideal gas is squeezed to half its volume at constant temperature. Its pressure", ["halves", "doubles", "stays the same", "becomes four times as large"], 1, r`At constant temperature $PV$ is constant, so half the volume means twice the pressure.`],
    ],
  },
  {
    slug: "uni-chemistry-1", title: "Structure, bonding and equilibrium, first year", subject: "Chemistry", track: "university",
    questions: [
      ["Quantum numbers", r`For an electron in a p orbital, the quantum number $l$ is`, ["0", "1", "2", "3"], 1, r`$l = 0$ is s, $l = 1$ is p, $l = 2$ is d and $l = 3$ is f.`],
      ["Hybridisation", r`The carbon atom in methane, $\text{CH}_4$, is`, [r`$sp$ hybridised`, r`$sp^2$ hybridised`, r`$dsp^2$ hybridised`, r`$sp^3$ hybridised`], 3, r`Four equal bonds pointing to the corners of a tetrahedron need four $sp^3$ orbitals.`],
      ["pH", r`Find the pH of $0.01\ \text{mol/dm}^3$ hydrochloric acid.`, ["2", "1", "0.01", "12"], 0, r`The acid ionises completely, so $[\text{H}^+] = 10^{-2}$ and $\text{pH} = -\log 10^{-2} = 2$.`],
      ["Equilibrium", "The forward reaction gives out heat. If the temperature is raised, the equilibrium", ["moves towards the products", "does not move", "moves towards the reactants", "stops"], 2, "The system opposes the change by favouring the direction that takes in heat, which here is the backward reaction."],
      ["Oxidation numbers", r`The oxidation number of manganese in $\text{KMnO}_4$ is`, ["+2", "+7", "+4", "+5"], 1, r`$+1 + x + 4(-2) = 0$, so $x = +7$.`],
      ["Concentration", r`4 g of NaOH is dissolved to make $500\ \text{cm}^3$ of solution. Its concentration is ($\text{NaOH} = 40\ \text{g/mol}$)`, [r`$0.1\ \text{mol/dm}^3$`, r`$2\ \text{mol/dm}^3$`, r`$0.05\ \text{mol/dm}^3$`, r`$0.2\ \text{mol/dm}^3$`], 3, r`$\frac{4}{40} = 0.1$ mol in $0.5\ \text{dm}^3$, so $\frac{0.1}{0.5} = 0.2\ \text{mol/dm}^3$.`],
      ["Kinetics", "A catalyst speeds up a reaction by", ["offering a path with a lower activation energy", "raising the temperature", "moving the equilibrium towards the products", "adding energy to the products"], 0, "It speeds up the forward and backward reactions equally, so equilibrium comes sooner but does not move."],
      ["Periodic trends", "Going from left to right across a period, atomic radius generally", ["increases", "stays the same", "decreases", "doubles"], 2, "The nuclear charge grows while electrons join the same shell, so they are pulled in more tightly."],
    ],
  },
];
