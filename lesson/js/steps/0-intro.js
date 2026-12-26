// אחראי: Claude. ההקדמה של המאמר: הבעיה, פיגר 1 ושאלת המחקר. הנוסח המלא נמצא בגיבוי הפרטי בלבד.
Book.add({
  id: 'paper-intro', part: 'Part 1: Megatron', title: 'The introduction: the problem the paper solves', minutes: 7,
  render(el, api) {
    Talk.read(el, api, QUOTES.u0);
    // לפי נבו (26.12.2026): גרף עדכני יותר מההרצאה של איתן זהבי במקום פיגר 1. פיגר 1 נשאר בתוך "The paper's own drawing"
    api.html(el, '<figure><img src="../assets/figures/compute-growth.png" alt="Computing power of sampled systems from 1960 to 2026 on a logarithmic scale, from about 1 MFLOPS for the IBM System/360 to about 1 ZFLOPS for OpenAI Stargate"><figcaption>E. Zahavi, “Computing and Networking for Cloud and AI-Factories”, NetSysAI, BGU, Oct 2026 · NVIDIA</figcaption></figure><p>The vertical axis is logarithmic: every line is 1,000 times more operations per second. The largest systems today are AI clusters such as xAI Colossus and OpenAI Stargate, close to 1 ZFLOPS. No single chip grew like that. The growth comes from connecting more and more GPUs, and the network between them is what this paper is about.</p><details><summary>The paper’s own drawing: Figure 1, model size over time</summary><figure class="narrow"><img src="../assets/figures/fig1.png" alt="Figure 1: model size over time on a logarithmic scale, from ELMo with 94 million parameters in 2018 to GPT-3 with 175 billion in 2020"><figcaption>Figure 1, p. 1 · Narayanan et al., SC ’21</figcaption></figure><p>From ELMo (94M) to GPT-3 (175B), models grew about 1,900 times in less than three years. The memory of a single GPU did not grow like that.</p></details>');
    Talk.discuss(el, api, { q: 'You have a model that does not fit on one GPU, and a thousand free GPUs. What is the first thing you would try to split?', a: ['Ideas from home', 'The examples, the layers, or the weights of each layer.'], b: ['What to ask about each idea', 'Does it solve the memory problem? How much communication does it need? Is anyone waiting?'] });
    api.html(el, '<p>Each idea solves one problem and creates another. So the paper does not ask which method is best. It asks how to combine them:</p>');
    api.quote(el, QUOTES.u0q);
    Talk.notes(el, api, [
      'Read (3 min): one student reads the text aloud. Ask for the two reasons that one GPU is not enough: memory and time.',
      'The graph (1 min): ask what one line on the vertical axis means before you say it. Then ask where the growth comes from: not from one faster chip, but from many GPUs and the network between them.',
      'Discuss (2 min): write the ideas on the board under three headings: examples, layers, inside a layer. These are DP, PP and TP.',
      'End with the question (1 min). Do not explain “strict optimizer semantics” yet. It has its own step.']);
    Talk.then(el, api, 'Before we combine them, we return to each method on its own, this time in depth.');
  },
});
