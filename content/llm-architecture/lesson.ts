import { defineLesson } from '@teach-me/lesson';

export default defineLesson({
  slug: 'llm-architecture',
  title: 'Inside an LLM: The Architecture, the Math, and Who Works on It',
  description:
    'Follow one 12-token prompt through a real 8-billion-parameter model: what the parts are, what the math does, what fits on a 32 GB GPU, and which engineers work on which part.',
  narration: {
    voice: 'Sulafat',
    style:
      'Warm and expressive, with real curiosity and a sense of wonder: one engineer sharing something they love with a friend. Vary the pace, and slow down slightly for the surprising moments. Sincere, never salesy.',
  },
  scenes: [
    {
      id: 'round-trip',
      title: 'One prompt, one round trip',
      kind: 'narrated',
      animation: 'RoundTripAnimation',
      narration: [
        {
          id: 'two-files',
          text: 'A model you can download is two things: a page of JSON config, and a big file of numbers. This one is Qwen 3: eight billion numbers, sixteen gigabytes.',
        },
        {
          id: 'pure-function',
          text: 'Everything else is a loop around one pure function.',
        },
        {
          id: 'split-tokens',
          text: 'Here\'s a prompt: "The bug is not in my code, it is in the". It splits into twelve tokens, each an integer from a vocabulary of about a hundred and fifty thousand. Tokens are common chunks of text, learned from data, so a rare word can break into several.',
        },
        {
          id: 'embed-lookup',
          text: "Each integer picks a row from a table. It's an array lookup, nothing clever. Out come twelve vectors, each about four thousand numbers long.",
        },
        {
          id: 'same-bug',
          text: 'At this point, "bug" has the same vector whether it\'s software or an insect.',
        },
        {
          id: 'block-stack',
          text: 'Context comes from thirty-six blocks: same structure, different weights. Twelve vectors in, twelve out, same shape. That array is called the residual stream. Watch the row for "it": each block can add clues from earlier tokens.',
        },
        {
          id: 'score-vocab',
          text: 'After a final normalization, a matrix turns the last vector into a score for every token in the vocabulary. The highest is "code". The model has read your "not in my code", and has doubts.',
        },
        {
          id: 'append-loop',
          text: 'Append that token and call the function again. That loop is all of text generation.',
        },
        {
          id: 'greedy-result',
          text: 'Keep taking the top token, and you get: it is in the code that is called by my code.',
        },
      ],
      checkpoint: {
        prompt:
          'Every call to the function starts from scratch. So when a chatbot remembers what you said ten minutes ago, where is that memory?',
      },
    },
    {
      id: 'attention-by-hand',
      title: 'Attention, by hand',
      kind: 'narrated',
      animation: 'AttentionByHandAnimation',
      narration: [
        {
          id: 'ask-it',
          text: 'Take the token "it". Its own vector can\'t say what "it" refers to. Attention lets it pull in information from earlier tokens, and from itself. We\'ll use just three of them.',
        },
        {
          id: 'query-key-value',
          text: "Three learned matrices turn each token's vector into three smaller ones. A query: what I'm looking for. A key: what I can be found by. And a value: what I hand over.",
        },
        {
          id: 'fuzzy-map',
          text: 'Think of a hash map where every key matches a little, and you get a blend instead of one hit.',
        },
        {
          id: 'dot-product',
          text: 'To compare a query with a key, multiply pairwise and add up. "It" against "bug" gives six.',
        },
        {
          id: 'other-scores',
          text: 'Against "code": two. Against itself: two. Bigger means a better match.',
        },
        {
          id: 'scale-scores',
          text: "Divide by the square root of the vector width, so scores don't blow up as vectors get wider. Here, that's two.",
        },
        {
          id: 'softmax',
          text: 'Then softmax: exponentiate, and divide by the total. Now they\'re positive weights that sum to one, and "bug" holds seventy-nine percent.',
        },
        {
          id: 'blend-values',
          text: 'Blend the values with those weights. Mostly "bug". That goes back into "it".',
        },
        {
          id: 'full-grid',
          text: 'In the real model, every token does this at once: a twelve by twelve grid of scores.',
        },
        {
          id: 'causal-mask',
          text: "The upper right is the future, so it's masked before the softmax: scores of minus infinity become weights of zero. No spoilers.",
        },
        {
          id: 'one-liner',
          text: 'All of it fits in one line of matrix math.',
        },
      ],
      checkpoint: {
        prompt:
          "Double the prompt length. What happens to the size of that score grid, and who notices first: the GPU's compute or its memory?",
      },
    },
    {
      id: 'attention-at-scale',
      title: '32 heads, positions, and a cache',
      kind: 'narrated',
      animation: 'AttentionAtScaleAnimation',
      narration: [
        {
          id: 'many-heads',
          text: "One head asks one question. Qwen 3 runs thirty-two per layer, each with its own query matrix. We'll come back to the keys and values. One more matrix mixes their outputs.",
        },
        {
          id: 'real-head',
          text: 'This is a real one, from layer twelve, reading our prompt. "It" puts seventy-four percent of its attention on "bug". Nobody programmed that. Training found it.',
        },
        {
          id: 'first-token',
          text: "Most other rows pile onto the first token. That's called an attention sink. Careful, though: these weights show what gets mixed in, not what decides the prediction.",
        },
        {
          id: 'no-position',
          text: 'But a dot product has no idea where tokens are.',
        },
        {
          id: 'rotate-vectors',
          text: 'So rotate each query and key by an angle that grows with its position. This is rotary position embedding, or RoPE.',
        },
        {
          id: 'shift-both',
          text: 'Move both tokens a hundred places, and the angle between them holds. Only distance matters.',
        },
        {
          id: 'recompute',
          text: 'Next problem: generating token one thousand would recompute keys and values for every token before it.',
        },
        {
          id: 'kv-cache',
          text: "Those can't change, because tokens never look right. So keep them. That's the K V cache: memoization that eats your VRAM.",
        },
        {
          id: 'cache-size',
          text: 'Give all thirty-two heads their own keys and values, and the cache grows by over half a megabyte per token.',
        },
        {
          id: 'shared-heads',
          text: "So every four query heads share one key and value head. That's a quarter of the cache, and still about six gigabytes at Qwen 3's full context.",
        },
        {
          id: 'prefill',
          text: "Back to our twelve tokens. The first pass is called prefill. It runs all twelve rows together and gives us the first prediction. That's your wait for the first token.",
        },
        {
          id: 'decode',
          text: 'Then comes decode: feed in just the new token, "code". Its query looks at thirteen positions, twelve of them cached. Every step adds one more, so a long session can slow down.',
        },
        {
          id: 'double-prompt',
          text: "Now double the prompt. Cache storage doubles, and so does the MLP work. But attention during prefill takes roughly four times the work: twice the rows, each looking back about twice as far. Pasting in the whole repo isn't free.",
        },
      ],
      checkpoint: {
        prompt:
          "An agent session has grown to 32,000 tokens. Which part of the GPU's work now grows with every new token, even though the weights haven't changed?",
      },
    },
    {
      id: 'block',
      title: 'The block, and where 8 billion numbers live',
      kind: 'narrated',
      animation: 'BlockAnimation',
      narration: [
        {
          id: 'two-halves',
          text: 'Attention moves information between tokens. The other half of a block, the MLP, works on each token alone. Attention is the network call; the MLP is local compute.',
        },
        {
          id: 'mlp-widen',
          text: "The MLP triples the vector's width, applies a gate, and shrinks it back.",
        },
        {
          id: 'mlp-gate',
          text: 'Two matrices widen the vector side by side. The gate is one of those results, passed through a nonlinear function, then multiplied with the other, number by number. A third matrix shrinks it back. Without the nonlinear part, stacked matrices collapse into a single matrix.',
        },
        {
          id: 'residual',
          text: "Each half adds its output to the vector instead of replacing it. Layers submit diffs; they don't rewrite the file. That helps keep deep stacks trainable.",
        },
        {
          id: 'normalize',
          text: 'Before each half, the vector is rescaled to a standard size, using its root mean square. Only the copy going in, though. The stream itself can still grow.',
        },
        {
          id: 'stamp-out',
          text: "That's the whole block, in two lines of code. Repeat thirty-six times, different weights. A final normalization prepares the last row for the output matrix.",
        },
        {
          id: 'count-layer',
          text: 'Now count, straight from the config. Attention: forty-two million per layer. MLP: a hundred and fifty-one million.',
        },
        {
          id: 'count-total',
          text: 'Times thirty-six, plus the embedding table, the output matrix, and a few norms: eight point one nine billion. Exactly the published count.',
        },
        {
          id: 'mlp-share',
          text: 'Two thirds of the model is MLP. Attention gets the famous paper. The MLP gets the parameters.',
        },
      ],
      checkpoint: {
        prompt:
          "Delete either every attention layer or every MLP. Which saves more memory, and which leaves a model that can't connect two words?",
      },
    },
    {
      id: 'next-token',
      title: 'Scores to words, and how it learned them',
      kind: 'interactive',
      component: 'NextTokenExplorer',
      intro: [
        {
          id: 'real-scores',
          text: 'These are the real scores for our prompt. Softmax again: scores in, probabilities out. "Code" gets twenty percent, "problem" ten, then a long tail.',
        },
        {
          id: 'temperature',
          text: 'Temperature divides the scores before the softmax. Low, and the favorites take nearly everything. High, and the tail gets a vote.',
        },
        {
          id: 'top-p',
          text: 'Top-p keeps only the likeliest tokens that together reach ninety percent.',
        },
        {
          id: 'loss',
          text: 'Train mode runs the same function, but now we know which word came next. The loss is minus the log of the probability it got. Confident and right: near zero. Surprised: large.',
        },
        {
          id: 'shift-targets',
          text: 'Slide the prompt by one, and every position has a target. Given "The", predict "bug". Given "The bug", predict "is". The causal mask hides each answer, so training scores all positions in parallel. Generating can\'t: it has to wait for each new word.',
        },
        {
          id: 'nudge',
          text: "Arrows show which way each score should move. But training can't edit scores, only weights. Backpropagation works out how each of the eight billion contributed, and an optimizer nudges them, over trillions of tokens. Training on conversations and feedback then turns a text predictor into an assistant.",
        },
        {
          id: 'try-it',
          text: 'Sample a few words, hot and cold. Then switch to train mode, and insist the answer was "kitchen".',
        },
      ],
      checkpoint: {
        prompt:
          'With top-p off, at which temperature does "everything else" outweigh the ten named words? Does a sharper distribution guarantee correct code?',
      },
    },
    {
      id: 'variants',
      title: 'Same skeleton, swapped parts',
      kind: 'narrated',
      animation: 'VariantsAnimation',
      narration: [
        {
          id: 'skeleton',
          text: "Newer models keep this skeleton. They swap what's inside the two boxes, almost always to save memory or bandwidth.",
        },
        {
          id: 'expert-grid',
          text: 'A mixture of experts replaces the MLP with many smaller ones: a hundred and twenty-eight per layer in this bigger Qwen 3.',
        },
        {
          id: 'expert-routing',
          text: 'A small router picks eight per token. The next token gets its own eight.',
        },
        {
          id: 'expert-cost',
          text: 'It stores thirty billion parameters, but uses about three billion per token. Memory pays for all of them, bandwidth for a few.',
        },
        {
          id: 'expert-myth',
          text: "The experts aren't a lawyer and a Python guy. The split is learned, and rarely maps to human topics.",
        },
        {
          id: 'sliding-window',
          text: 'Now attention. In gpt-oss, every other layer only sees the last hundred and twenty-eight tokens.',
        },
        {
          id: 'linear-state',
          text: "Or replace the log with a running aggregate, as Qwen 3.8 does in three of every four layers. That's linear attention. Its state never grows.",
        },
        {
          id: 'linear-catch',
          text: "The catch: it's a lossy summary. So every fourth layer keeps full attention, with direct access to every past token.",
        },
        {
          id: 'sparse-index',
          text: 'Or keep the log and read less of it. Sparse attention uses a cheap index to pick older tokens.',
        },
        {
          id: 'qwen-four',
          text: 'Qwen 4, from December 2026, combines experts, linear layers and sparse attention.',
        },
        {
          id: 'read-spec',
          text: 'Now its name is readable. 35B: thirty-five billion core parameters. A3B: about three billion active per token.',
        },
        {
          id: 'hidden-table',
          text: 'Check the file size too. The name omits a twenty-billion-parameter lookup table.',
        },
      ],
      checkpoint: {
        prompt:
          'A config says num_experts: 256, num_experts_per_tok: 8, and three linear layers for each full-attention layer. Which of these saves memory, which saves bandwidth, and which does neither for the weights you must store?',
      },
    },
    {
      id: 'will-it-fit',
      title: 'Will it run on 32 GB?',
      kind: 'interactive',
      component: 'WillItFitExplorer',
      intro: [
        {
          id: 'memory-budget',
          text: 'A consumer card like the RTX 5090 has thirty-two gigabytes. Set a little aside for the runtime. Two things fill the rest: the weights, and the K V cache.',
        },
        {
          id: 'quantize',
          text: 'Weights are parameters times bits. Quantization stores small integers plus a shared scale. At four bits, you accept some rounding error, and the file shrinks to under a third.',
        },
        {
          id: 'speed-ceiling',
          text: "Each new token has to read the active weights from memory. So divide the card's bandwidth by those bytes for a rough speed limit. Then add the cache, which gets read at every step too. That's why a long context slows you down even when it fits.",
        },
        {
          id: 'try-it',
          text: 'Pick a model, a precision and a context length, and watch the tank. Then find the one setup that holds the longest context.',
        },
      ],
      checkpoint: {
        prompt:
          'Exactly one of the five models holds a 256K context here. Which one, and which two choices in its attention layers make that possible?',
      },
    },
    {
      id: 'who-does-what',
      title: 'Who works on which part (optional)',
      kind: 'interactive',
      component: 'WhoDoesWhatExplorer',
      intro: [
        {
          id: 'model-life',
          text: '"AI engineer" covers several different jobs. Lay them along a model\'s life: data, pretraining, post-training, serving, product.',
        },
        {
          id: 'research',
          text: 'On the left, research. The daily unit is the experiment: form a hypothesis, train something, find out you were wrong.',
        },
        {
          id: 'systems',
          text: 'In the middle, systems. Keep thousands of GPUs busy, find out why a run slowed down, make each token cheaper. Caches, precision and bandwidth live here.',
        },
        {
          id: 'applied',
          text: 'On the right, applied. The model is a dependency you call. You build context, tools and agents around it, then prove it works.',
        },
        {
          id: 'job-ads',
          text: 'In one analysis of 2026 job ads for AI engineers, seventy-three percent mention LLMs. Nine percent mention training models.',
        },
        {
          id: 'evals',
          text: 'Evals are tests for a function that can answer differently every time. So run many realistic cases, more than once, and score them. And since several answers can be right, even the grading takes judgment.',
        },
        {
          id: 'manual-review',
          text: 'In a survey of about a thousand engineers building with AI, sixty-one percent said they review output by hand. Apparently, even at the frontier of artificial intelligence, somebody still has to read the pull request.',
        },
        {
          id: 'pick-role',
          text: "Pick a role to see the work, the math it touches, and what you'd bring from software.",
        },
      ],
      checkpoint: {
        prompt:
          'A support agent gives a wrong answer 5% of the time. What would each of these roles do about it on Monday morning?',
      },
    },
  ],
});
