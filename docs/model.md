# LiveTown: the simulation model

**Date:** 2026-12-27 · **Describes:** the rules the town follows, not how they are programmed. For scope, status and open decisions see `spec.md`; for history see `execution-log.md`.

> **Changes decided, not built** (`decisions.md`, ADR-014 and ADR-016): four needs in place of six with levels; illness reduced to "sick" and "shaken"; no taxes, pensions, spoiling, electricity bills or solar power; a simpler path from a broken law to its penalty; rules written by AI from building blocks. This document describes the town as it runs today.

> **Usual values.** Forty-two of these numbers can be changed for a single town. This document gives the usual ones; `themes.md` lists them with their limits.

> **How to read the numbers.** Every value here was chosen by hand so that the town behaves plausibly. None was estimated from real data. The model can show what follows from its assumptions; it cannot be used as evidence about real societies.

## 1. What is modelled
A small town of about 9, 14 or 24 people, plus their animals, buildings, plants, weather, market and laws. Nobody controls the town as a whole: what happens at town level (prices, feuds, laws, reputation) comes from people choosing one action at a time.

| Item | Value |
|---|---|
| Time step | 5 minutes |
| Year of life | 2 days up to age 18, then 4 days |
| Season | 4 days; a full cycle of seasons takes 16 days |
| Space | square grid of 20, 26 or 36 tiles per side |
| Population limit | 30, counting pregnancies; no new births above it |
| Chance | random, but the same starting number and the same interventions give the same history |

Ageing and the seasons run on different clocks: during one cycle of seasons a child ages eight years and a grown-up four. This is a known inconsistency, kept so that generations can be seen.

## 2. People
Each person has an age, gender, group (two or three per town), trade, one to three traits (kind, sly, brave and so on), five personality scores from 0 to 100 (openness, discipline, sociability, warmth, sensitivity), coins, a home, health, memories and a life goal. Children take half of their personality from their parents.

### 2.1 Needs
Six needs from 0 to 100, in five levels after Maslow: body (food, rest), safety, belonging, esteem (status), purpose (meaning).

| Need | What moves it |
|---|---|
| Food | falls about 3.2 an hour awake, 1.2 asleep; a meal gives 46 |
| Rest | falls about 2.9 an hour awake; sleep gives about 10 an hour |
| Belonging | falls about 2 an hour awake; contact raises it |
| Meaning | falls about 1.4 an hour awake; art, prayer, care and goals raise it |
| Safety | settles toward a level set by circumstances: a home (+), coins (+), being outdoors at night (−) |
| Status | settles toward a level set by how much others like the person, coins, and a life goal reached |

**Urgency.** The weight of a need with value *n* is

> w = ((100 − n) / 100)^1.7 × g, and × 1.25 for food and rest

where *g* is the smallest of 0.2 + 0.8·S over the lower levels, and S rises smoothly from 0 to 1 as that level goes from 10 to 42. An unmet lower need therefore dims the higher ones to as little as 20%, but never switches them off. The strict order Maslow proposed is disputed, so the softer version was chosen.

**Mood** follows the average of the needs, each counted up to 75, minus up to 22 points for grief. It changes slowly.

### 2.2 How a person chooses
When free, a person lists everything possible now, and each option gets a score:

> score = need gained × urgency − distance − price + habit of the hour + trait + personality + memory + goal + feeling + weather + conscience + prejudice + illness

They then pick among the best four options that score within 7 points of the best. When four qualify, the odds are about 74, 19, 5 and 2%. People are therefore mostly sensible and sometimes not.

**The hour** matters: morning, work, lunch, evening, supper and night each favour different actions, and each person has their own waking and sleeping time.

### 2.3 Memory
Events leave marks that change later choices. A mark's strength halves over a fixed time, and the reason for a choice is always shown.

| Mark | Weight | Half-life in days |
|---|---|---|
| Someone killed a person they loved | 1.5 | 20 |
| Cheated on | 1.3 | 16 |
| Lost someone | 1.3 | 12 |
| Attacked | 1.2 | 9 |
| Robbed | 1.0 | 6 |
| Helped | 1.0 | 5 |
| Lied to | 0.8 | 6 |
| Turned down | 0.8 | 4 |
| Heard gunshots | 0.7 | 3 |

People avoid those who wronged them, may confront them, and return help with company or gifts.

### 2.4 Feelings
Anger, sadness, joy and fear rise with sudden changes in needs and with events, fade over hours, and change choices, walking speed and posture.

### 2.5 Life goals
Eleven kinds, such as getting rich, finding love, making peace or seeing justice done, each with three or four steps. A goal adds to the score of the actions that advance it. After reaching one, a person takes up another.

## 3. Relationships
Each person holds three separate values toward each other person, and they need not be mutual: **affection** (−100 to 100), **trust** (−100 to 100) and **attraction** (0 to 100). Each drifts back to its own baseline:

> r(t) = b + (r₀ − b) × 2^(−t / h)

| Value | Half-life above the baseline | Below the baseline |
|---|---|---|
| Affection | 9 days | 24 days |
| Trust | 14 days | 40 days |
| Attraction | 10 days | 10 days |

So harm lasts longer than kindness. The baseline depends on family ties, group, how hostile the two groups are, and a fixed compatibility between the two people.

- **Love.** Courtship, couples, marriage, divorce, affairs and agreed open couples. People can also fall in love suddenly, at first on one side only.
- **Emotions about others.** Jealousy, envy, compassion, and joy in a partner's happiness with someone else.
- **Limits.** Attraction exists only between unrelated adults. Sex is never shown and needs both to want it; no order can override this.

## 4. Life course and households
| Stage | Ages |
|---|---|
| Baby, carried | 0 to 1 |
| Child | 2 to 10 |
| Apprentice | 11 to 17 |
| Adult | 18 to 66 |
| Retired | from 67, with a pension of 2 coins a day |

- **Death of old age** is possible from 68. The daily chance is (age − 66)² × 0.000275, so the chance over a year of life does not depend on how long the year lasts.
- **Trade.** An apprentice learns from a parent, someone they like, or a trade the town lacks.
- **Births.** Pregnancy lasts 2 days. A couple holds off when the pantry is low, food is dear (above 1.9 coins), or there are already more than two children at home.
- **Newcomers** arrive when working adults fall below 72% of the founding population: a 30% chance a day, or 70% when below half. About half come as couples.
- **Households.** Married couples share their money. Parents, grandparents and retired people feed, comfort, nurse, fetch and put children to bed. Orphans are taken in.
- **Grief** depends on the tie and halves in 5 to 14 days (longest for a child). It returns in waves and around every sixteenth day after the death. Company eases it.

## 5. Mind and body
**Stress** rises with unmet needs, grief, debt, conflict and fear, and falls with rest, joy and company. **Resilience** depends on sensitivity, discipline, friends, meaning and hardships already overcome.

- **Trauma.** A severe event can leave a lasting trauma. Its depth depends on resilience, and it comes back near the place where it happened. Recovering from one makes a person more resilient.
- **Mental illness.** Lasting stress can lead to depression, anxiety, post-traumatic stress, burnout or insomnia. Talking with someone trusted or a doctor helps. Children get no diagnosis.
- **Fear** of fire, storms and violence depends on personality; terrified people run for shelter.
- **Physical illness.** Cold, flu, stomach illness, infected wound and pneumonia. The chance and the severity depend on health, food, rest, stress, age and exercise; winter, wet or cold weather and an unheated home raise the chance. Flu, colds and stomach illness spread between people who are close. Doctors, bed rest and soup help. Someone who recovers is immune to that illness for 14 days.
- **Hunger** does not kill directly. After eight hours with nothing in the body it lowers health, which makes illness more dangerous.

## 6. Conscience, gossip and law
**Unwritten rules.** Ten norms, such as not stealing, not lying and doing one's share. Each has a strength in the town and an adherence per person:

> pressure felt = town strength × personal adherence

It holds people back before the act and causes shame after it. A norm weakens each time it is broken and strengthens when an offender is shamed in public. A rule that nobody defends wears away.

**Gossip.** People pass on what they saw. Listeners believe it or not depending on their trust in the teller and in the person described. Some rumours are lies, and the liar can be found out.

**Laws** need people at every step:
1. An adult proposes a law or a repeal, usually over a grievance.
2. The town meets at 18:00. At least 30% of adults (and at least three) must come; there is one second try.
3. A majority decides. Votes depend on the person's own habits, grievances, traits and opinion of the author.
4. The clerk writes it down. Only then does it count.
5. A breach matters only if someone sees it, reports it, and a guard acts. Witnesses may protect friends, and guards can be bribed or refused.

Penalties are a fine (section 7.6), public shaming, a day at home, or banishment. A town starts with its founding laws and one that calls for an autumn festival.

**Before the act.** A person who is about to break a law weighs it: the honest most, the sly least. An expected fine adds a weight that grows with its size and shrinks with what the household owns, and is halved where nobody keeps order. The same fine therefore holds back the poor more than the rich.

**Laws in the player's own words.** Such a law brings a new deed into town, for example whistling. The deed has a pull (how many feel like doing it), traits that like or dislike it, and possibly known acts that it includes. Some people do it from the day it is proposed, allowed or not, and voters judge it by their traits. If the law demands the deed, people do it once a day.

**Prejudice** is an attitude toward another group. It starts from the hostility between the groups and the person's traits; children take 70% of their parents' average. Harm raises it, good contact lowers it. **Blame** follows misfortune: some people pick a culprit, more often someone they are prejudiced against, whether or not that person did it.

## 7. Economy
Coins are never created or destroyed. They move between people, the market, the town treasury and visiting vendors.

### 7.1 Who owns what
- Each home has its own **pantry** and **woodpile**.
- Food and wood workers own what they produce. They keep what the household needs and sell the rest. They get no wage.
- **Stone, metal and cloth** belong to the town as a whole. People who produce them, and those in services, get a wage from the treasury.

### 7.2 Using things up
| What | How fast |
|---|---|
| Meals | about 1.7 a day per adult; a child's meal counts 0.6 |
| Food spoiling per day | pantry 5%, town store 6%, market 10%, carried 15% |
| Firewood | burnt whenever it is below 9 degrees, more when colder |

Something cold in town stops the town store from spoiling.

### 7.3 Prices
Food and wood each have one price for the whole town, between 0.3 and 6 coins. It moves once a day:

> new price = old price × (1 + 0.2 × (wanted − offered) / (wanted + offered + 1))

"Offered" is what was brought that day plus 40% of the stock left. "Wanted" is what households would buy at that price, counted once per household per day. Sellers get 92% of the price.

### 7.4 Changing trade
At midnight people compare what trades earn. They switch when the gain is large enough to overcome habit: at least about 1.3 times their income, more for people over 45, the skilled, the stubborn and the proud. At most about one adult in twelve switches per day, and not again for five days.

**Skill** sets how much a worker produces. A new trade starts at 65% and improves with practice. A person who returns to an old trade gets back 95% of the skill they had.

### 7.5 Town money
A tax of 25% on coins above 15 is taken daily, and stops while the treasury holds more than 7 coins per person. Fines and electricity bills also bring coins in. The treasury pays wages, pensions, building wood and food for the common kitchen. Every coin that enters or leaves it is recorded by kind, for today and yesterday.

### 7.6 Fines
1. The fine is paid from the household's money, as far as that goes.
2. If somebody was harmed (robbed, attacked, lied to, shouted at) and lives in another home, they get half of what was paid. The town gets the rest.
3. What is missing becomes a debt. Half of everything the person earns goes to it until it is paid. It adds to their stress.

### 7.7 When food runs out
Children of the house eat first. Then people without food may gather some themselves, ask a friend, steal from the market, or eat in the common kitchen.

### 7.8 Vendors
A travelling vendor may come when a stock is low, sells what is missing, and spends part of the money before leaving.

### 7.9 What happens in practice
Measured on 2026-12-27 with the built-in rules:
- **A bad harvest** raises the price, draws people into food work, and passes: see `execution-log.md`.
- **An ageing town has dearer food.** As founders retire, fewer workers feed the same number of people. Prices rise for about 40 days, level off, rise again when a wave of children is born, and fall when those children start to work.

## 8. Things people build
An invention is described by its parts, its uses (25 kinds, such as eat, play, worship) and its properties (20, such as flammable, warm, loud). Uses and properties decide what it does to those who use it. A new thing must pass a trial in a copy of the town before it is built.

- **Origin.** People have ideas by themselves about once a day, while fewer than 14 inventions stand. The player can also ask for one.
- **Materials** come from the town store.
- **Knowledge.** People learn about a thing by passing near it.
- **Wear.** Use, fire and disasters damage things; people repair them.
- **Disposal.** People take apart what is beyond repair or has not been used for two days. At first only the maker does it, and after three days anybody may. Whatever is left for six days falls apart by itself. Buildings of the founding town, occupied homes, graves and sculptures are never thrown away by people on their own.
- **After disposal.** Up to half of the materials return to the town store, depending on condition. The maker is sad; if someone else threw away a thing still in use, they are angry. People who lose their home move to another one. The town rebuilds a missing home, kitchen or market.

## 9. Electricity
Power comes from outside over a line that branches like a tree: a fallen pole darkens everything behind it until someone repairs it. Homes pay a daily bill and are cut off once it has been unpaid for more than three days. A home can buy solar panels or a wind turbine, store power in a battery, and sell the surplus at half price. Output follows sun, wind and hour.

## 10. Nature
- **Weather.** Eight kinds, with odds that depend on climate (six) and season. Temperature depends on climate, season, weather and hour. Weather changes clothes, walking speed, activities, health and harvest.
- **Harvest.** Food work gives 5% more in spring, 15% more in summer and autumn, and 8% less in winter; 25% less in a storm and 70% less in a drought.
- **Water** freezes after lasting frost and can be walked on.
- **Plants.** Seven soils and nine small plants, each growing where the soil suits it, ageing and seeding. Trees take three rounds of cutting. Cutting stops when half of the original trees are left.
- **Fire** starts from hot things, meteors or people. It jumps to buildings and trees nearby, further with wind and heat, rarely in rain. Up to seven adults form a bucket line from the nearest water.
- **Animals.** Dogs, cats, chickens and cattle eat, sleep, play, breed, age and die; hens give eggs and cows give milk. Wild animals are shy and never hurt people.

## 11. Shared events
- **Festivals.** People bring decorations, celebrate for about seven hours, and clear up.
- **Disasters and wonders.** Twelve kinds, such as tornado, flood or eclipse. They can damage buildings, start fires, and change needs, stocks and work. They never kill.
- **Violence.** Arguments, fights, theft and killings can happen without orders; they follow from hatred, temper, need and weak conscience. Death is permanent.

## 12. What the player can do
Watch, suggest (a person may refuse) or control (a person obeys, and the consequences follow). The player can also bring in inventions, characters, animals, vehicles and events; propose laws through an adult citizen; change the weather or season; throw things away; change the numbers behind each theme; and compare two futures of the same town.

## 13. Limits set on purpose
- No gore, nudity or sexual scenes; no sexual coercion of any kind.
- No romance involving children, relatives or animals.
- Children never fight, are never attacked, and never die.
- No suicide or self-harm.
- Prejudice exists only between the town's invented groups.
- The last three people of a town cannot be killed.

## 14. Main simplifications
| Simplification | Consequence |
|---|---|
| Parameters chosen, not estimated | Only comparisons within the model mean anything |
| A year of life is 2 days for a child, 4 for a grown-up | A grown-up eats about seven meals between birthdays; prices and ageing do not share a time scale |
| One price per good; no bargaining, loans or savings with interest | The only debts are unpaid fines and electricity bills; no price differences between sellers |
| Only food and wood are traded | Other trades depend on the treasury |
| Earnings are known to everybody | Trades adjust faster than they would with limited knowledge |
| Two or three groups, one town, at most 30 people | Chance weighs heavily; single runs say little, so compare many |
| People weigh only the present moment | No planning ahead, except life goals and couples who postpone a child |
