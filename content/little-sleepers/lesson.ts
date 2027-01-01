import { defineLesson } from '@teach-me/lesson';

export default defineLesson({
  slug: 'little-sleepers',
  title: 'Little Sleepers: Why Nights Are Hard, and Why That Makes Sense',
  description:
    'Three small bears, two sleep systems and one tired grown-up: how sleep works from babyhood to age five, and why it can be so hard for everyone.',
  narration: {
    voice: 'Sulafat',
    style:
      'Warm, calm and unhurried, like a kind friend talking quietly at the kitchen table after the children are finally asleep. Gentle humor with a smile in the voice. Never lecturing, never sugary.',
  },
  scenes: [
    {
      id: 'two-systems',
      title: 'Two things that have to line up',
      kind: 'narrated',
      animation: 'TwoSystemsAnimation',
      narration: [
        {
          id: 'meet-bears',
          text: 'Meet three little bears. Pip is a baby. Juniper is three. Moss is four, or, as Moss will tell you, nearly five. Real bears sleep all winter. These are not that kind of bear.',
        },
        {
          id: 'long-meeting',
          text: "If bedtime sometimes feels like a very long meeting that nobody is chairing, there are good reasons. Most of them are biology, not something you're doing wrong.",
        },
        {
          id: 'fill-jar',
          text: "Sleep runs on two systems. The first is sleep pressure. Picture a jar that fills with sand while you're awake, and empties while you sleep.",
        },
        {
          id: 'small-jar',
          text: 'Little ones seem to fill up faster than grown-ups do. That helps explain why babies need naps, and why a long afternoon can end in tears over the wrong cup.',
        },
        {
          id: 'body-clock',
          text: 'The second system is the body clock. It keeps its own daily rhythm, set mostly by light. In the evening, melatonin rises, and the body gets ready for night.',
        },
        {
          id: 'line-up',
          text: 'Falling asleep is easiest when the two line up: a full jar, and a clock that says night.',
        },
        {
          id: 'too-early',
          text: 'Too early, and the clock may still be saying daytime. In one small study, toddlers who went to bed close to their melatonin rise took longer to fall asleep, and protested more.',
        },
        {
          id: 'too-late',
          text: "Too late, and the jar overflows. Some children droop. Others get wild, or weepy, or suddenly hilarious. It looks like extra energy. Often, it's a tired brain running low on brakes.",
        },
        {
          id: 'missed-nap',
          text: "When researchers had toddlers skip a single nap, they showed less joy and more frustration over puzzles. So no, you're not imagining it.",
        },
      ],
      checkpoint: {
        prompt:
          "Think of one recent hard bedtime. Was the jar not full yet, was it overflowing, or was the clock somewhere else entirely? It's fine if you can't tell. Often nobody can.",
      },
    },
    {
      id: 'play-with-a-day',
      title: 'Play with a day',
      kind: 'interactive',
      component: 'DayExplorer',
      intro: [
        {
          id: 'read-chart',
          text: 'Here is one pretend day. The sandy hill is sleep pressure, rising while a bear is awake. The moonlit band is when the body clock opens the door to night.',
        },
        {
          id: 'pick-bear',
          text: 'Pick a bear. Then slide the wake-up time, the nap, or bedtime, and watch whether the two line up.',
        },
        {
          id: 'try-nap',
          text: "Take away Juniper's nap, or give Moss a late one. The same bedtime can be easy on Monday, and a circus on Tuesday.",
        },
        {
          id: 'just-a-sketch',
          text: "It's a simplified sketch, not a prediction, and not a schedule to follow. Real children haven't read it.",
        },
      ],
      checkpoint: {
        prompt:
          'Which change moved things the most? And how many of those do you really get to control on an ordinary day?',
      },
    },
    {
      id: 'night-waves',
      title: 'Everybody wakes up at night',
      kind: 'narrated',
      animation: 'NightWavesAnimation',
      narration: [
        {
          id: 'draw-waves',
          text: 'Nobody sleeps in one long straight line. We travel in waves, down into deep sleep, and back up near the surface.',
        },
        {
          id: 'surface',
          text: 'For a grown-up, one wave takes very roughly an hour and a half. You surface, turn the pillow over, and usually never know it happened.',
        },
        {
          id: 'baby-waves',
          text: "A baby's waves are shorter, more like an hour. That means more visits to the surface, all night long.",
        },
        {
          id: 'pip-calls',
          text: "Sometimes Pip drifts back down alone. Sometimes Pip checks who's there, at full volume. Pip isn't plotting. Pip is small, and would like some company.",
        },
        {
          id: 'count-babies',
          text: "In a study of nearly four hundred babies, more than a third weren't yet sleeping six hours in a row at six months. At twelve months, more than a quarter.",
        },
        {
          id: 'no-link',
          text: "And the researchers found no link between those broken nights and how the babies were developing. That doesn't make it easy on you. We'll come back to you.",
        },
        {
          id: 'new-thought',
          text: 'In small studies, babies woke more around the time they began to crawl. And later in the first year comes a big new thought: you still exist when you leave the room. Pip would like you back.',
        },
        {
          id: 'safe-crib',
          text: 'Nights change, but a safe crib always looks the same. Pip goes down on the back, on a firm, flat surface, with nothing else in there. Once a baby rolls easily both ways, they can stay how they settle.',
        },
        {
          id: 'sleepy-feeds',
          text: 'If you might nod off during a feed, a sofa or armchair is the most dangerous place. An adult bed cleared of pillows and blankets is less risky, though still not recommended for sleep. As soon as you wake, Pip goes back to the crib.',
        },
      ],
      checkpoint: {
        prompt:
          'The next time someone asks, "So, is the baby sleeping through yet?", what would you like to answer?',
      },
    },
    {
      id: 'three-ages',
      title: 'Three ages, three kinds of hard',
      kind: 'narrated',
      animation: 'ThreeAgesAnimation',
      narration: [
        {
          id: 'sleep-ranges',
          text: 'Here is what sleep experts recommend across a whole day and night, naps included. For babies from four months, twelve to sixteen hours. For three to five year olds, ten to thirteen.',
        },
        {
          id: 'wide-bars',
          text: 'Look how wide those bars are. Two children the same age can be three hours apart, and both be typical.',
        },
        {
          id: 'nap-fades',
          text: "Juniper's nap is on its way out. Maybe. By age three, about a third of children have stopped napping. By five, most have. In between, it can be too much on Tuesday, and badly missed on Wednesday.",
        },
        {
          id: 'one-more',
          text: 'Juniper has also discovered having opinions. One more story. One more sip of water. The other pajamas. Bedtime is a goodbye, and a small person would like some say in it.',
        },
        {
          id: 'tiny-choices',
          text: 'So some families hand over the tiny decisions. Which pajamas? Which book? Bedtime itself is not up for a vote.',
        },
        {
          id: 'dragon',
          text: "Then there's Moss, whose imagination is wonderful, and does not clock out at night. Now something lives behind the curtain. The fear is real, even when the dragon isn't.",
        },
        {
          id: 'nightmare',
          text: 'Nightmares tend to come in the second half of the night. Moss wakes up, remembers, and wants you. Comfort helps. You are here, and it was a dream.',
        },
        {
          id: 'night-terror',
          text: "Night terrors usually come earlier, out of deep sleep. A child may scream, eyes wide open, and not know you. It's awful to watch. But they aren't really awake, and won't remember. Stay close, keep them safe, and let it pass.",
        },
      ],
      checkpoint: {
        prompt:
          "One child screams at ten in the evening and doesn't seem to see you. Another wakes at four and tells you all about a wolf. What might be going on with each of them?",
      },
    },
    {
      id: 'borrowed-calm',
      title: 'Borrowing your calm',
      kind: 'narrated',
      animation: 'BorrowedCalmAnimation',
      narration: [
        {
          id: 'dull-idea',
          text: 'So, what helps? Nothing works every night. But one of the better supported ideas is also the dullest: the same few things, in the same order.',
        },
        {
          id: 'more-nights',
          text: "In a survey of ten thousand mothers, the more nights a week there was a routine, the better children tended to sleep. That can't prove the cause. But some nights counted, too.",
        },
        {
          id: 'dim-lights',
          text: 'Each step is a small signal that night is coming. Light is a strong one. In a small study of preschoolers, an hour of bright light before bed held back most of their melatonin.',
        },
        {
          id: 'share-breath',
          text: "The other signal is you. Small children can't reliably calm themselves yet, so they borrow calm from someone close by. A slower breath. A quieter voice. A hand on the back.",
        },
        {
          id: 'calm-enough',
          text: "Calm doesn't have to mean serene. Slightly calmer than the person lying on the floor because of a sock will do.",
        },
        {
          id: 'three-at-once',
          text: "Now do that three times over, with one pair of arms. Pip is done by seven. Juniper needs the last word. Moss needs the curtain checked. It's not one bedtime. It's three bedtimes in a trench coat.",
        },
        {
          id: 'overlap',
          text: 'Some families share the first part, with one book for everyone, then peel off, one at a time. Some give the oldest an audiobook while the baby settles. And some nights, skip the bath. Nobody will write to the newspaper.',
        },
      ],
      checkpoint: {
        prompt:
          'Which two or three small things already happen on most evenings? That may be your routine, and you already have it.',
      },
    },
    {
      id: 'and-you',
      title: 'And you?',
      kind: 'narrated',
      animation: 'AndYouAnimation',
      narration: [
        {
          id: 'still-awake',
          text: 'Which brings us to the one who is awake for all of it. You.',
        },
        {
          id: 'parent-sleep',
          text: 'Researchers in Germany followed thousands of parents. Sleep dropped sharply after a birth, most of all for mothers. Up to six years later, on average, neither mothers nor fathers had fully got it back.',
        },
        {
          id: 'low-battery',
          text: "So if you're tired, that isn't bad planning. Broken sleep shortens anyone's patience, and makes small things feel enormous.",
        },
        {
          id: 'training-debate',
          text: "Then there's the sleep training debate. Those methods help some families, at least for a while. One trial checked in five years later, and found no lasting harm, and no lasting benefit. Experts still disagree, and many advise against it before six months. Loving parents land on both sides.",
        },
        {
          id: 'small-kindness',
          text: "For you, small things count. Trade half a night, if there's someone to trade with. Go to bed before the laundry does. Say yes to the casserole.",
        },
        {
          id: 'ask-doctor',
          text: 'Do talk to your pediatrician if a child often snores, gasps, or seems to pause in their breathing, if night terrors keep happening, or simply if you are worried. Struggling to breathe is an emergency, so call right away. And if you feel low or anxious, you deserve care too.',
        },
        {
          id: 'makes-sense',
          text: 'Two systems, learning to line up. Nights made of waves. Small people, each growing at their own speed. It makes sense that this is hard.',
        },
        {
          id: 'good-night',
          text: "You're not doing it wrong. You're doing it tired. Good night, bears.",
        },
      ],
      checkpoint: {
        prompt: 'What is one small thing that could make tonight a little kinder, for you?',
      },
    },
  ],
});
