# Inside an LLM: The Architecture, the Math, and Who Works on It

- **Slug:** `llm-architecture`
- **Description:** Follow one 12-token prompt through a real 8-billion-parameter model: what the parts are, what the math does, what fits on a 32 GB GPU, and which engineers work on which part.
- **Audience:** Experienced software engineers who use AI coding agents daily. Fluent in code, arrays and systems thinking; no linear algebra or ML training background assumed.
- **Target length:** ~17–19 min including exploration. About 1,700 narrated words across eight scenes; even density matters more than the total (one idea per segment, ~10 s).
- **Narration:** keep the existing Sulafat voice and conversational engineering style.

## Learning goals

1. Learner can trace a prompt through a transformer (tokens → vectors → blocks → scores → next token) and state the tensor shape at each step. Distinguish prompt prefill from single-token decode.
2. Learner can work through one attention head by hand with small numbers, and explain what multiple heads, position encoding and the KV cache add.
3. Learner can name the parts of a transformer block and derive a model's parameter count from its `config.json`.
4. Learner can read a modern model's spec (mixture of experts, hybrid attention, quantization) and estimate whether it fits in 32 GB and what limits its speed.
5. Learner can explain what training optimizes, using the same forward pass plus one loss number. Explain why training can score many positions in parallel while generation depends on earlier samples.
6. Learner can tell apart the main AI engineering roles by daily work, by the part of the model they touch, and by distance from ordinary software engineering.

## Guidance for later stages

- **Pace:** the audience is quick. No recaps, no "as we saw", no "in this scene we will". State a thing once and move on. If a beat only restates the visual, cut it.
- **Common thread:** the prompt `The bug is not in my code, it is in the` runs through Qwen3-8B. The model's top guess for the next word is " code". That is a real result, and the running joke.
- **Humor:** dry, at most one joke per scene. Suggested lines are in the beats. Never explain them.
- **Math:** always small numbers first, then the real shape. Formulas may appear on screen as code-like text; narration says what they do.
- **Real vs made-up numbers:** the 4-wide vectors in scene 2 and the small examples in scenes 3, 4 and 7 are invented for teaching; label them "toy numbers" on screen. Everything in "Reference data" is measured or published.
- **Screen space:** scenes use a small viewBox (about 320 wide, text at least 12 units), so show a few labelled items at a time and draw big tensors as proportional blocks with their shape written beside them.
- **Consistent visual language:** each token has a chip; vectors are horizontal strips; attention, MLP and embedding parts each keep one color plus a distinct shape or label throughout (don't rely on color alone).
- **Speaking:** write "K V cache", "eight billion", "four-bit". Avoid reading long numbers aloud; put them on screen.

## Scenes

### 1. `round-trip` — One prompt, one round trip

- **Kind:** narrated
- **Why this kind:** a fixed pipeline whose order matters; builds the map every later scene zooms into.
- **Goals:** 1
- **Word budget:** ~220
- **Beats:**
  1. Load the model architecture from code, its dimensions from JSON and its learned weights from one or more files (~16 GB at 16 bits). A separate tokenizer maps text to IDs. Start with the stateless forward pass, then add caching.
  2. Text becomes tokens. The prompt splits into 12, each an integer: " bug" is 9876. Byte-level BPE starts from bytes and applies learned merges. A token can cover part of a word or include a leading space. The model reserves 151,936 rows, including padding.
  3. Each integer indexes a table of 151,936 rows × 4,096 columns. It's an array lookup, no cleverness. Result: a `[12, 4096]` array. At this point " bug" has the same vector whether it's software or an insect.
  4. 36 identical-shaped blocks each take `[12, 4096]` and return `[12, 4096]`. This is where the vectors pick up context. Call this array the residual stream. Trace the row for " it" from a fixed lookup to a context-dependent representation as blocks add updates; highlight that row going in and coming out.
  5. After final RMSNorm, the last row is multiplied by a final matrix and becomes 151,936 scores, one per output row. Highest: " code". The model has reviewed the claim "not in my code" and has doubts.
  6. Append the chosen token, call the function again. That loop is all of text generation. Always taking the top token continues: "…it is in the code that is called by my code."
- **Visual:** Config snippet (4 lines: `hidden_size: 4096`, `num_hidden_layers: 36`, `num_attention_heads: 32`, `vocab_size: 151936`) next to a large "weights" block. Prompt splits into 12 chips, IDs appear under them. Chips drop into a tall table and come out as 12 strips. Strips travel through a stack labelled ×36, the shape label staying the same. The last strip fans out into a bar chart with " code" on top. A chip flies back to the end of the prompt and an arrow closes the loop.
- **Checkpoint:** "Every call to the function starts from scratch. So when a chatbot remembers what you said ten minutes ago, where is that memory?"

### 2. `attention-by-hand` — Attention, by hand

- **Kind:** narrated
- **Why this kind:** a short calculation where each step feeds the next; timing the numbers to the voice is the teaching.
- **Goals:** 2
- **Word budget:** ~210
- **Beats:**
  1. Take the token " it". On its own, its vector doesn't know what "it" refers to. Attention lets a token pull information from itself and tokens before it.
  2. Each token's vector is multiplied by three learned matrices to get three smaller vectors: a query (what I'm looking for), a key (what I can be found by), a value (what I hand over). Think of a hash map where every key matches a bit, and you get a blend instead of one hit.
  3. Compare with a dot product: multiply pairwise, add up. Query of " it" `[2,0,1,1]` against key of " bug" `[2,1,1,1]` = 4+0+1+1 = 6. Against " code" `[0,2,1,1]` = 2. Against itself `[1,0,0,0]` = 2. Bigger means a better match.
  4. Divide by the square root of the vector width (√4 = 2) so scores don't blow up as vectors get wider: 3, 1, 1.
  5. Softmax: exponentiate, divide by the total. Any scores become positive weights that sum to one: 0.79, 0.11, 0.11.
  6. Blend the values with those weights: `[7.9, 1.1, 1.1, 0]`. Mostly " bug". That goes back into " it".
  7. Tokens to the right are masked out: their scores are set to minus infinity, so their weight is zero. The model can't read ahead. No spoilers.
  8. Real shapes: every token does this at once. Q and K are `[12, 128]`, and Q times K transposed is a `[12, 12]` grid of scores. The same few lines of matrix math, bigger.
- **Visual:** Three token chips (" bug", " code", " it"; the example uses only these three, labelled "toy numbers"). Q/K/V strips of 4 cells slide out. Cells pair up, products appear, sums land in a score column: 6, 2, 2 → 3, 1, 1 → 0.79, 0.11, 0.11 (bars). Value strips scale by weight and merge. Then zoom out to a 12×12 grid with the upper-right triangle greyed out, and one line of pseudocode: `softmax(Q @ K.T / sqrt(d) + mask) @ V`.
- **Numbers:** values are `bug [10,0,0,0]`, `code [0,10,0,0]`, `it [0,0,10,0]`. Exact weights 0.787, 0.107, 0.107.
- **Checkpoint:** "Double the prompt length. What happens to the size of that score grid, and who notices first: the GPU's compute or its memory?"

### 3. `attention-at-scale` — 32 heads, positions, and a cache

- **Kind:** narrated
- **Why this kind:** three additions to one picture, each solving a problem the previous picture has.
- **Goals:** 2, 4
- **Word budget:** ~320
- **Beats:**
  1. Qwen3-8B has 32 heads of width 128, each with its own query projection. Concatenate the 32 outputs to 4,096 and mix with the output projection. Hold back the shared keys and values until beat 5, where they solve a problem.
  2. A real head: layer 12, head 1 (counting from zero). " it" puts 74% of its attention on " bug". This measures the mixing weight. To assess the effect on predictions we also need the values and downstream operations. Many rows focus on the first token, a pattern called an attention sink. Its function here is uncertain. Weights show what gets mixed in, not what decides the prediction.
  3. Problem: a dot product has no idea where tokens are. Fix: rotate each query and key by an angle that grows with its position (RoPE, rotary position embedding). Different coordinate pairs rotate at different rates. For fixed input vectors the rotation contributes relative position to the dot product.
  4. Generating token 1,000 would recompute keys and values for every token before it. Causality means appending a token leaves them unchanged, so cache them.
  5. If every query had separate K/V: 36 layers × (key + value) × 32 heads × 128 numbers × 2 bytes = 576 KiB per token. Qwen3-8B lets every 4 query heads share one key/value head: 8 instead of 32 (grouped-query attention). Now 144 KiB per token, 5.6 GiB at 40,960 tokens.
  6. Prefill processes all 12 prompt positions together and produces the first prediction. Decode feeds just the sampled token through the stack, appends its K/V and predicts again.
  7. Double the prompt: cache and MLP work double, full attention during prefill roughly quadruples. Three separate segments for beats 6 and 7.
- **Visual:** The 12×12 grid from scene 2 multiplies into a fan of 32. One comes forward as a real heatmap (matrix in "Reference data") with the " it" row highlighted and the " bug" cell labelled 0.74. Then two arrows on a dial: positions 1 and 8, angle between them; both shift by 100 positions and the angle stays the same (toy: 10° per step, 70° apart, cos 70° = 0.34 both times). Then a cache as an append-only log: each new token adds one column while old columns stay. Last, 32 key/value blocks collapse into 8, and the bytes-per-token counter drops from 576 to 144 KiB.
  - Contrast prefill [12, 4096] with decode [1, 4096] attending over 13 positions. At fixed model width, doubling prompt length roughly quadruples full-attention work and doubles MLP work and KV storage. Each cached decode step still reads a growing prefix, O(n) for full attention. Tie prefill to first-token latency and decode to time between tokens. For the doubled prompt, draw the 12- and 24-token grids to scale: twice the side, about four times the area.
- **Checkpoint:** "An agent session has grown to 32,000 tokens. Which part of the GPU's work now grows with every new token, even though the weights haven't changed?"

### 4. `block` — The block, and where 8 billion numbers live

- **Kind:** narrated
- **Why this kind:** assembly followed by a running sum; both are sequences.
- **Goals:** 1, 3
- **Word budget:** ~230
- **Beats:**
  1. Attention moves information between tokens. The other half of a block, the MLP (feed-forward network), works on each token alone. Attention is the network call; the MLP is local compute.
  2. MLP: widen from 4,096 to 12,288, apply a nonlinear gate, shrink back. Gate and content are combined as down(SiLU(gate(x)) * up(x)) (SwiGLU). Without a nonlinearity, stacked matrices would collapse into a single matrix.
  3. Residuals: each part adds its output to the vector instead of replacing it. Layers submit diffs, they don't rewrite the file. That keeps a 36-layer stack trainable.
  4. RMSNorm divides each row by its root mean square with a small stability term and applies learned per-channel scales. Each branch gets a normalized input. The residual stream itself can still grow.
  5. That's the whole block, in two lines of code. Repeat 36 times with different weights. Show x = x + attention(norm1(x)), then x = x + mlp(norm2(x)). Finish the stack with logits = output(final_norm(x[-1])).
  6. Now count, straight from the config. Attention per layer: 41.9M. MLP per layer: 151.0M. Times 36, plus the embedding table and the output matrix at 622M each: 8.19 billion. It matches the published count exactly.
  7. Two thirds of the model is MLP. Attention gets the famous paper; the MLP gets the parameters.
- **Visual:** One horizontal strip (the residual stream) runs through the scene. An attention box and an MLP box branch off, each with a small norm box in front and a plus sign where it rejoins. Code beside it: `x = x + attn(norm1(x))` / `x = x + mlp(norm2(x))`. The MLP opens to show 4,096 → 12,288 → 4,096. The block stamps out ×36. Finally a stacked bar fills to 8.19B: MLP 66%, attention 18%, embedding + output 15%.
- **Optional toy numbers, if a value needs showing:** gate `[2, -2]` through SiLU → `[1.76, -0.24]`, times content `[3, 3]` → `[5.28, -0.72]`. RMSNorm: `[3, 4]` has root mean square 3.54 → `[0.85, 1.13]`.
- **Checkpoint:** "Delete either every attention layer or every MLP. Which saves more memory, and which leaves a model that can't connect two words?"

### 5. `next-token` — Scores to words, and how it learned them

- **Kind:** interactive
- **Why this kind:** temperature and loss are both "turn it and watch the bars move" ideas. The data is the real output for the running prompt.
- **Goals:** 1, 5
- **Word budget:** ~270 (intro)
- **Beats (intro narration):**
  1. These are the real scores for the prompt. Softmax again: scores in, probabilities out. " code" gets 20%, " problem" 10%, and there's a long tail behind them.
  2. Temperature divides the scores before the softmax. Lower temperatures concentrate mass on the leaders. High: the tail gets a vote. At p = 0.9, top-p then keeps only the most likely tokens that together reach 90%. Drag it and sample a few.
  3. Now switch to training. Same function, but this time we know the word that came next. The loss is minus the log of the probability the model gave it. Confident and right: near zero. Surprised: large.
  4. Slide the prompt one place to form targets. Inputs [The, bug, is] predict [bug, is, not]. During pretraining all three answers are available. The causal mask lets us score all positions in parallel without leaking future tokens. Generation must wait for each sample.
  5. Average loss over supervised positions. Backpropagation computes weight gradients and an optimizer updates parameters to reduce expected loss over many batches. Individual steps can raise loss. Instruction tuning on example conversations and feedback-based training help turn a text predictor into an assistant.
- **Visual / interaction:**
  - Horizontal bars: top 10 tokens plus an "everything else (151,926 other output rows)" bar.
  - **Generate mode:** temperature slider 0.2–2.0 in steps of 0.1; "top-p 0.9" toggle with the text "N candidates survive"; a "Sample" button that shows one alternative completion of the unchanged prompt and keeps a short history of draws. A draw from outside the top 20 shows as "‹something from the tail›" because only the top 20 have names in the data.
  - **Train mode:** pick the true next word from " code", " problem", " compiler", " kitchen". Show probability and loss, and label the logit gradient p − y, where y is 1 for the target and 0 elsewhere. Arrows show the opposite direction, y − p, for direct logit descent. Actual weight updates couple the logits. Disable sampling controls in training.
  - Reference line: guessing uniformly over the vocabulary has a loss of 11.9. " kitchen" scores 11.0, so the model gives it only about 2.5 times the probability of a uniform guess.
- **Checkpoint:** "With top-p off, at which temperature does "everything else" outweigh the ten named words? Does a more concentrated distribution guarantee correct code?" (From the data: the mass outside the top 10 is 48.8% at 1.0 and 61.7% at 1.1.)

### 6. `variants` — Same skeleton, swapped parts

- **Kind:** narrated
- **Why this kind:** before/after swaps on a diagram the learner now knows.
- **Goals:** 4
- **Word budget:** ~210
- **Beats:**
  1. Newer models keep the skeleton: embed, mix tokens, compute per token, repeat, score. They swap what's inside the two boxes, almost always to save memory or bandwidth.
  2. Swap the MLP for a mixture of experts. Qwen3-30B-A3B has 128 smaller MLPs per layer; a small router scores them and each token uses 8. It stores 30.5 billion parameters and uses about 3 billion per token. You pay rent on all of them but only talk to a few.
  3. The "experts" aren't a lawyer and a Python guy. The split is learned and rarely maps to human topics.
  4. Swap some of the attention. gpt-oss-20b alternates full attention with layers that only see the last 128 tokens.
  5. Or replace the log with a running aggregate: Qwen3.8-27B uses Gated DeltaNet, a form of linear attention, in 3 of every 4 layers. Its state has a fixed size however long the context gets. The catch is that it's a lossy summary, so every fourth layer keeps full attention for direct access to individual past positions. Access does not guarantee accurate retrieval.
  6. Or keep the log and read less of it: sparse attention uses a cheap index to pick which older tokens to attend to. Qwen4-35B-A3B, from December 2026, combines all of it: experts, linear layers, sparse attention with a budget of 2,048 tokens.
  7. So a spec sheet is readable now. "35B-A3B" advertises roughly 35 billion parameters with 3 billion active per token. And read the file size too: Qwen4's name leaves out a 20-billion-parameter lookup table.
- **Visual:** The block from scene 4 at center. The MLP box flips into a grid of 128 small squares; 8 light up, and a different 8 for the next token. Then the attention box: a column of layers labelled full / window / linear / sparse. For each type a small context strip shows what is kept: everything, the last 128, one fixed-size box, a few picked cells. Last frame: a spec sheet for Qwen4-35B-A3B with each line linked to its part of the diagram.
- **Checkpoint:** "A config says `num_experts: 256`, `num_experts_per_tok: 8`, and three linear layers for each full-attention layer. Which of these saves memory, which saves bandwidth, and which does neither for the weights you must store?"

### 7. `will-it-fit` — Will it run on 32 GB?

- **Kind:** interactive
- **Why this kind:** three multiplications with real trade-offs; learners build the intuition by breaking the budget themselves.
- **Goals:** 3, 4
- **Word budget:** ~190 (intro)
- **Beats (intro narration):**
  1. Budget for weights, cache and runtime allocations. Assume one sequence and 16-bit cached keys and values.
  2. Weights are parameters times bits. Quantization stores small integers plus a shared scale: a bit of rounding error, and at four bits the file is about 30% of its 16-bit size. (On screen, toy: `[0.12, -0.50, 0.33, 0.07]`, scale 0.0714 → integers `[2, -7, 5, 1]` → back to `[0.14, -0.50, 0.36, 0.07]`.)
  3. Single-user decode often spends much of its time reading weights. Divide peak bandwidth by estimated active weight bytes for a rough comparison. At long contexts, reading the cache can also dominate. For example, at 40K the 32B model has 10 GiB of cached K/V alongside 18.4 GiB of four-bit weights.
  4. Pick a model, a precision and a context length. Find the config that fits a 256K context.
- **Visual / interaction:**
  - Controls: model (5 options), precision (16-bit / 8-bit / 4-bit), context (8K, 32K, 40K, 128K, 256K; options above the model's published maximum are disabled, with the reason shown).
  - A vertical 32 GiB tank fills with weights, KV cache and a fixed 1.5 GiB runtime reserve (an assumption; label it "~1.5 GiB runtime"). Overflow spills over the top with "CUDA out of memory" and the number of GiB missing.
  - Readouts: weights GiB, cache GiB, estimated free GiB and two bandwidth estimates in tokens/s. Compare weights alone with weights plus one full KV read per decode step.
  - Optional note (collapsed): FlashAttention computes the same attention in tiles. Architecture and efficient implementation are separate concerns.
  - A "show the math" line with the current numbers filled in.
  - Bonus chip "DeepSeek-V4-Flash": 159.6 GB on disk as published. Result: "you're going to need a bigger boat". No cache or speed shown.
  - Formulas and data are in "Reference data".
- **Checkpoint:** "Exactly one of the five models holds a 256K context here. Which one, and which two choices in its attention layers make that possible?" (Answer: Qwen3.6-35B-A3B at 4-bit, ~27 GiB. Linear attention layers and few key/value heads keep the cache at 5 GiB. Mixture of experts helps its speed, not its fit.)

### 8. `who-does-what` — Who works on which part (optional)

- **Kind:** interactive
- **Why this kind:** learners care about different roles; a map to explore gives depth on demand without a long list being read out.
- **Goals:** 6
- **Word budget:** ~190 (intro)
- **Beats (intro narration):**
  1. "AI engineer" covers several quite different jobs. Lay them along a model's life: data and pretraining, post-training, serving, product.
  2. On the left, research. The daily unit is the experiment: form a hypothesis, train something, find out you were wrong, with graphs.
  3. In the middle, systems. Keep thousands of GPUs busy, find out why a run slowed down, make each token cheaper. Scenes 3 and 7 are the job here: caches, batching, precision, bandwidth.
  4. On the right, applied. The model is a dependency you call. You build context, tools, retrieval and agents around it, and then prove it works. In one analysis of 35,000 job ads for AI engineers in 2026, 73% mention LLMs and 9% mention training models.
  5. Evals measure quality across representative examples. Even a deterministic answer can be hard to grade when several answers are valid. In a self-selected 2026 survey of about a thousand engineers building with AI, 61% reported manual review. That measures adoption, not effectiveness; the screen says it was opt-in. Close on the joke that somebody still has to read the pull request.
  6. Pick a role to see the work, the math it touches, and what a software engineer already brings.
- **Visual / interaction:** The model pipeline as a horizontal track (data → pretraining → post-training → serving → product). Role buttons sit above the stages they cover. Selecting a role lights up its stages and opens a card: "What the days contain", "Math you'd touch" (chips naming scenes 1–7), "What carries over from software", "What you'd need to learn", and a 4-step "distance from software engineering" scale. A secondary toggle, "What job ads ask for", shows the three-title comparison table as bars. Footnote on the role cards: "Activities from published job postings, December 2026. Titles vary by company. Distance is our judgment." (That is when the postings J1–J10 were read. The job-ad percentages have their own period, January–October 2026, shown in that view.)
- **Role cards (content):** see the table in "Reference data".
- **Checkpoint:** "A support agent gives a wrong answer 5% of the time. What would each of these roles do about it on Monday morning?"

## Reference data

### Prompt run (scenes 1, 3, 5) — measured

Produced by running the published `Qwen/Qwen3-8B` weights (revision `b968826d9c46dd6066d109eabc6255188de91218`) with Hugging Face `transformers` in 32-bit floats, on the raw prompt without a chat template. The greedy continuation in scene 1 came from the same weights in bfloat16.

| #   | Token  | ID   | #   | Token   | ID   | #   | Token  | ID  |
| --- | ------ | ---- | --- | ------- | ---- | --- | ------ | --- |
| 0   | `The`  | 785  | 4   | ` in`   | 304  | 8   | ` it`  | 432 |
| 1   | ` bug` | 9876 | 5   | ` my`   | 847  | 9   | ` is`  | 374 |
| 2   | ` is`  | 374  | 6   | ` code` | 2038 | 10  | ` in`  | 304 |
| 3   | ` not` | 537  | 7   | `,`     | 11   | 11  | ` the` | 279 |

**Top 20 scores (logits) for the next token:** code 20.81, problem 20.14, test 19.72, system 19.44, way 18.69, environment 18.62, logic 18.20, data 18.20, input 18.18, library 18.15, question 17.64, testing 17.46, API 17.43, server 17.24, model 17.17, Python 17.15, compiler 17.10, judge 17.09, website 17.04, algorithm 17.00. (All have a leading space.)

**Probabilities at temperature 1:** code 0.196, problem 0.100, test 0.066, system 0.050, way 0.023, environment 0.022. Tokens outside the top 20 hold 0.432 together.

**Loss if this were the true next word:** code 1.63, problem 2.31 (2.30 when reconstructed from the rounded logits in scene 5), compiler 5.34 (p = 0.0048, rank 17), kitchen 11.03 (p = 0.000016, rank 2,721; logit 11.41). Uniform guess: ln(151,936) = 11.93.

**Tail by temperature.** To compute exact probabilities at temperature T, add the tail as one extra entry: `Z = Σ exp(logit_i / T) + exp(tailLSE)`. "Top-p survivors" is how many tokens are needed to reach 90%.

| T   | tailLSE | tail mass | top-p survivors | T   | tailLSE | tail mass | top-p survivors |
| --- | ------- | --------- | --------------- | --- | ------- | --------- | --------------- |
| 0.2 | 86.690  | 0.000     | 1               | 1.2 | 19.355  | 0.676     | 7,226           |
| 0.3 | 58.893  | 0.000     | 2               | 1.3 | 18.543  | 0.762     | 12,613          |
| 0.4 | 45.152  | 0.001     | 2               | 1.4 | 17.875  | 0.826     | 19,650          |
| 0.5 | 37.020  | 0.007     | 3               | 1.5 | 17.319  | 0.872     | 28,017          |
| 0.6 | 31.690  | 0.028     | 5               | 1.6 | 16.850  | 0.904     | 37,086          |
| 0.7 | 27.964  | 0.079     | 12              | 1.7 | 16.452  | 0.927     | 46,064          |
| 0.8 | 25.242  | 0.169     | 69              | 1.8 | 16.111  | 0.944     | 54,425          |
| 0.9 | 23.189  | 0.293     | 318             | 1.9 | 15.815  | 0.956     | 61,948          |
| 1.0 | 21.603  | 0.432     | 1,258           | 2.0 | 15.557  | 0.965     | 68,601          |
| 1.1 | 20.354  | 0.564     | 3,465           |     |         |           |                 |

With top-p on: if survivors ≤ 20, keep that many bars and renormalize. If more, all 20 bars stay, the tail is cut to `0.9 − top-20 mass`, and everything is divided by 0.9.

**Attention weights, layer 12, head 1** (zero-based; row = the token looking, column = the token looked at; cells right of the diagonal are 0). Rounded, so rows may not sum to exactly 1:

```text
0  The   1.00
1  bug   0.99 0.01
2  is    0.69 0.29 0.02
3  not   0.55 0.39 0.03 0.02
4  in    0.90 0.07 0.01 0.01 0.02
5  my    0.95 0.02 0.00 0.00 0.01 0.01
6  code  0.87 0.01 0.00 0.00 0.01 0.09 0.03
7  ,     0.31 0.32 0.05 0.09 0.13 0.03 0.06 0.01
8  it    0.09 0.74 0.06 0.02 0.03 0.01 0.04 0.01 0.00
9  is    0.93 0.01 0.00 0.00 0.00 0.00 0.03 0.01 0.01 0.00
10 in    0.94 0.01 0.00 0.00 0.00 0.00 0.02 0.00 0.01 0.00 0.00
11 the   0.89 0.02 0.00 0.00 0.01 0.05 0.01 0.00 0.00 0.00 0.00 0.00
```

This head was picked because it had the highest " it" → " bug" weight of all 36 × 32 heads. Don't claim it is "the pronoun head"; one prompt doesn't show that.

### Qwen3-8B parameter count (scene 4)

Config: `hidden_size` 4096, `num_hidden_layers` 36, `num_attention_heads` 32, `num_key_value_heads` 8, `head_dim` 128, `intermediate_size` 12288, `vocab_size` 151936, embeddings not tied to the output matrix. [S1]

| Part                       | Calculation                                     | Parameters                      |
| -------------------------- | ----------------------------------------------- | ------------------------------- |
| Embedding table            | 151,936 × 4,096                                 | 622,329,856                     |
| Attention, per layer       | Q 4096×4096 + K, V 4096×1024 each + O 4096×4096 | 41,943,040 (+256 for Q/K norms) |
| MLP, per layer             | 3 × 4,096 × 12,288                              | 150,994,944                     |
| Norms, per layer           | 2 × 4,096                                       | 8,192                           |
| All 36 layers              | 36 × 192,946,432                                | 6,946,071,552                   |
| Final norm + output matrix | 4,096 + 151,936 × 4,096                         | 622,333,952                     |
| **Total**                  |                                                 | **8,190,735,360**               |

The total equals the published count. [S1]

### GPU calculator (scene 7)

- Budget: treat 32 GB as 32 GiB (1 GiB = 2^30 bytes). Runtime reserve 1.5 GiB is an assumption.
- `weights GiB = file bytes / 2^30`, using the real file sizes below.
- `cache GiB = cache bytes per token × context tokens / 2^30`; K = 1,024 tokens. Bytes per token = full-attention layers × 2 × KV heads × head size × 2 bytes. The small fixed state of linear-attention layers is ignored.
- `weight-only tokens/s = 1,792 × 10^9 / (file bytes × active parameters / total parameters)`. This proxy assumes uniform bytes per parameter and one read per active weight. Embedding lookups, mixed precision, cache reuse, KV traffic, kernel overhead and compute can all change the result in either direction. Use for comparison only.
- `with-cache tokens/s = peak GiB per second / (estimated active weight GiB + KV cache GiB)`. At 40K on Qwen3-32B Q4 this gives about 59 tokens/s.

| Model           | Total params | Active params | Max context | Cache per token | 16-bit GB | 8-bit GB (Q8_0) | 4-bit GB (Q4_K_M) |
| --------------- | ------------ | ------------- | ----------- | --------------- | --------- | --------------- | ----------------- |
| Qwen3-8B        | 8.19B        | all           | 40,960      | 147,456 B       | 16.38     | 8.710           | 5.028             |
| Qwen3-32B       | 32.76B       | all           | 40,960      | 262,144 B       | 65.52     | 34.818          | 19.762            |
| Qwen3-30B-A3B   | 30.53B       | 3.04B         | 40,960      | 98,304 B        | 61.07     | 32.484          | 18.557            |
| Qwen3.8-27B     | 27.78B       | all           | 262,144     | 65,536 B        | 55.56     | 29.047          | 16.564            |
| Qwen3.6-35B-A3B | 35.95B       | ~3B           | 262,144     | 20,480 B        | 71.90     | 36.903          | 22.135            |

GB here is 10^9 bytes. Real 4-bit files land near 4.9 bits per weight because scales are stored too and some tensors keep higher precision. The 3.04B for Qwen3-30B-A3B is calculated from its config (including the output matrix); ~3B for Qwen3.6 is from its name. Sources: [S1]–[S5], [S9].

Values to test the component against (1.5 GiB reserve included):

- Qwen3-32B, 4-bit, 40K: 18.4 + 10.0 + 1.5 = 29.9 GiB, fits. Weight-only estimate ~91 tokens/s.
- Qwen3.8-27B, 8-bit, 32K: 27.1 + 2.0 + 1.5 = 30.6 GiB, fits. At 128K: 36.6, doesn't.
- Qwen3.8-27B, 4-bit, 256K: 15.4 + 16.0 + 1.5 = 32.9 GiB, just misses. Weight-only estimate ~108 tokens/s.
- Qwen3.6-35B-A3B, 4-bit, 256K: 20.6 + 5.0 + 1.5 = 27.1 GiB, fits. Weight-only estimate ~970 tokens/s.

### Architecture facts (scene 6)

- Qwen3-30B-A3B: 48 layers, hidden size 2048, 128 experts per layer of width 768, 8 used per token. Per layer that's 604M expert parameters stored and 38M used. [S3]
- gpt-oss-20b: 24 layers alternating a 128-token sliding window and full attention; 32 experts, 4 used per token. [S6]
- Qwen3.8-27B: 64 layers as 16 × (3 Gated DeltaNet + 1 gated full attention). [S4]
- Qwen4-35B-A3B (created 2026-12-03): 40 layers as 10 × (3 Gated DeltaNet + 1 sparse attention), 256 experts with 8 routed + 1 shared, sparse budget 2,048 tokens. The model card lists 35B with 3B active, plus a 20B n-gram embedding table and 2B for multi-token prediction; the files hold 56.8B parameters. The table can be left on SSD and read on demand. [S7], [S10]
- Trend, optional line: in Sebastian Raschka's gallery of open models, no model from the second half of 2026 uses full attention in every layer. [S10]

### Role cards (scene 8)

Activities are paraphrased from postings; "carries over", "to learn" and "distance" are editorial. Distance: 1 = close to ordinary software engineering, 4 = far.

| Role                                      | Stages                           | What the days contain                                                                                                                                                                                                                                                                                    | Math touched                                                    | Carries over                                                | To learn                                                    | Distance |
| ----------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------- | -------- |
| **Research scientist**                    | pretraining, post-training       | Form hypotheses; design and run experiments, small toy ones and large ones; analyze results; build the tooling to see what a model does inside; write it up [J1]                                                                                                                                         | Scenes 2–6, down to the derivations                             | Experiment tooling, debugging                               | Linear algebra, statistics, a research track record         | 4        |
| **Research engineer** (training)          | data, pretraining, post-training | Implement and scale training methods; run experiments on efficiency and quality; debug anything from hardware errors to odd training curves; build monitoring and evaluation; be on call during big runs. One posting describes the ideal split as about 50/50 research and engineering [J2], [J3], [J4] | Scenes 4–6: loss, block variants, parameter counts              | Distributed systems, observability, on-call calm            | PyTorch or JAX, training dynamics, reading papers fast      | 3        |
| **Training & inference systems engineer** | pretraining, serving             | Profile runs and find the bottleneck in compute, network or storage; write low-precision GPU kernels; design request routing, batching and autoscaling across thousands of accelerators; support new architectures [J5], [J6], [J7]                                                                      | Scenes 3 and 7: KV cache, bandwidth, quantization               | Performance work, distributed systems, Rust/C++             | GPU programming and memory behavior, model internals        | 2        |
| **AI engineer** (applied)                 | product                          | Build LLM features and agents; design context, tools and retrieval; write evals; study failures from production and fix them; watch cost and latency [J8], [J11]                                                                                                                                         | Scenes 1, 5 and 7, mostly as intuition: context, sampling, cost | Nearly everything: APIs, testing, production, product sense | Evals, working with nondeterminism, when not to use a model | 1        |
| **Forward-deployed engineer**             | product, at a customer           | Build production systems inside a customer's environment, from prototype to launch; scope work, run evals, bring lessons back to the product team; travel (25–50% in two postings) [J9], [J10]                                                                                                           | Same as AI engineer                                             | Full-stack delivery, consulting, communication              | Evals, plus the customer's industry                         | 1        |

"ML engineer" is the title in between: training, fine-tuning and serving a company's own models. It appears in the job-ad comparison:

| Job ads that mention… (2026)                               | AI engineer | ML engineer | Research engineer |
| ---------------------------------------------------------- | ----------- | ----------- | ----------------- |
| LLMs                                                       | 73.4%       | 50.3%       | 52.6%             |
| Agents                                                     | 62.0%       | 32.6%       | 35.3%             |
| Evaluation or benchmarks                                   | 44.3%       | 41.1%       | 54.4%             |
| PyTorch, TensorFlow or JAX                                 | 23.2%       | 52.0%       | 52.0%             |
| Training models                                            | 8.9%        | 20.9%       | 30.0%             |
| A PhD                                                      | 5.4%        | 16.6%       | 49.4%             |
| Previous job was in software engineering (people, not ads) | 32.6%       | 22.3%       | 22.3%             |

Based on 35,045 / 22,452 / 2,747 unique postings from January–October 2026. The source is a recruiting company, so present it as "one analysis". [J11]

Evaluation methods (survey of ~1,050 engineers building with AI, mid-2026, self-selected): manual review 61%, LLM as judge 41%, golden datasets 27%. [J12], [J13]

No source was found that measures how these engineers divide their hours. Don't show time percentages or an hour-by-hour day as if it were data.

## Accuracy notes for the script

- Qwen3 also normalizes queries and keys before the dot product (QK-norm). Scene 2 skips it; don't say the toy calculation is "exactly" what Qwen3 does.
- "Trained by predicting the next token" describes pretraining. Post-training adds other objectives.
- The causal mask gives attention some order information even without RoPE. Say "the dot product has no idea of position", not "the model can't know word order".
- "Attention reads every token" holds for full attention. Scene 6 is about the exceptions.
- Mixture of experts reduces weights read per token, not weights stored.
- The Qwen3 models are from April 2025 and are used because the architecture is the clean textbook case. Say so if the script calls anything "current".

## Sources

All opened on 2026-12-31. Configs are at `https://huggingface.co/<repo>/raw/main/config.json`; parameter counts and file sizes come from the Hugging Face model API for the same repo.

**Models and hardware**

- [S1] Qwen3-8B: https://huggingface.co/Qwen/Qwen3-8B; quantized files: https://huggingface.co/Qwen/Qwen3-8B-GGUF
- [S2] Qwen3-32B: https://huggingface.co/Qwen/Qwen3-32B; quantized files: https://huggingface.co/Qwen/Qwen3-32B-GGUF
- [S3] Qwen3-30B-A3B: https://huggingface.co/Qwen/Qwen3-30B-A3B; quantized files: https://huggingface.co/Qwen/Qwen3-30B-A3B-GGUF
- [S4] Qwen3.8-27B: https://huggingface.co/Qwen/Qwen3.8-27B; quantized files (third party): https://huggingface.co/unsloth/Qwen3.8-27B-GGUF
- [S5] Qwen3.6-35B-A3B: https://huggingface.co/Qwen/Qwen3.6-35B-A3B; quantized files (third party): https://huggingface.co/unsloth/Qwen3.6-35B-A3B-GGUF
- [S6] gpt-oss-20b: https://huggingface.co/openai/gpt-oss-20b
- [S7] Qwen4-35B-A3B model card: https://huggingface.co/Qwen/Qwen4-35B-A3B
- [S8] DeepSeek-V4-Flash (159.6 GB of weights): https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash
- [S9] RTX 5090: 32 GB GDDR7 from https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/; 1,792 GB/s from https://www.tomshardware.com/pc-components/gpus/nvidia-geforce-rtx-5090-review (seen in search results; equals 512 bits × 28 Gbps ÷ 8)
- [S10] Sebastian Raschka, December 2026 roundup: https://magazine.sebastianraschka.com/p/roundup-looped-transformers-qwen4

**Concepts** (standard references; IDs and titles checked, papers not reread)

- Attention: https://arxiv.org/abs/1706.03762 · RoPE: https://arxiv.org/abs/2104.09864 · Grouped-query attention: https://arxiv.org/abs/2305.13245 · SwiGLU: https://arxiv.org/abs/2002.05202 · RMSNorm: https://arxiv.org/abs/1910.07467 · Mixture of experts: https://arxiv.org/abs/1701.06538 · Gated DeltaNet: https://arxiv.org/abs/2412.06464 · Attention on the first token ("attention sinks"): https://arxiv.org/abs/2309.17453 · Qwen3 report: https://arxiv.org/abs/2505.09388

**Roles** (postings disappear when filled; content as of the date above)

- [J1] Research Scientist, Interpretability (Anthropic): https://job-boards.greenhouse.io/anthropic/jobs/4980427008
- [J2] Research Engineer, Pretraining (Anthropic): https://job-boards.greenhouse.io/anthropic/jobs/5119713008
- [J3] Research Engineer, Pretraining Scaling (Anthropic; the 50/50 split and on-call): https://job-boards.greenhouse.io/anthropic/jobs/4938432008
- [J4] Research Engineer, Production Model Post-Training (Anthropic): https://job-boards.greenhouse.io/anthropic/jobs/4613592008
- [J5] Performance Engineer (Anthropic): https://job-boards.greenhouse.io/anthropic/jobs/4020350008
- [J6] Software Engineer, Inference (Anthropic): https://job-boards.greenhouse.io/anthropic/jobs/5385998008
- [J7] Training Performance Engineer (OpenAI): https://jobs.ashbyhq.com/openai/6eb386ac-9056-4795-aa79-a27e105faf5c
- [J8] Applied AI Engineer, Codex Core Agent (OpenAI): https://jobs.ashbyhq.com/openai/577e6673-0a4a-491b-9a0d-facbdd3bdf3c
- [J9] Forward Deployed Engineer (Anthropic; 25–50% travel): https://job-boards.greenhouse.io/anthropic/jobs/5423029008
- [J10] Forward Deployed Engineer (OpenAI; up to 50% travel): https://jobs.ashbyhq.com/openai/967f94aa-1706-4dba-ac89-bfbc2c38b688
- [J11] Kello, analysis of 2026 job postings and careers: https://kello.ai/blog/hire-ai-engineers/
- [J12] 2026 AI Engineering Survey (Notion, Amplify, Vercel; 1,053 responses): https://www.notion.com/lp/ai-engineering-survey
- [J13] Write-up of the survey talk, source of the 61/41/27% evaluation figures (the survey page's text doesn't include them): https://www.conspicuoustechnologist.com/2026/07/aiwf-state-of-ai-engineering-survey/

## Deferred to a possible follow-up

- **Training in depth:** backpropagation, optimizers, scaling laws, training across many GPUs.
- **Post-training:** instruction tuning, reinforcement learning, reasoning models, LoRA fine-tuning at home.
- **Faster serving:** batching, speculative decoding, prefix caching.
- **Inside the newer parts:** how Gated DeltaNet and sparse attention work, latent attention, looped transformers.
- **Tokenizer construction; image and audio input; interpretability.**
- **Building evals:** a hands-on lesson, and a path from software engineering into each role.

## Open questions

- Check revised narration timing against the existing Sulafat recording before regenerating audio.
- Some model facts will date quickly (scene 6, December 2026). Recheck them if the lesson is produced much later.
