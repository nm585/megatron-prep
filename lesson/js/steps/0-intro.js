// אחראי: Claude. ההקדמה של המאמר. ממתין לקובץ ה-PDF כדי להביא את הקטעים ואת פיגר 1 כלשונם.
Book.add({
  id: 'paper-intro', part: 'Part 1: Megatron', title: 'The introduction: the problem the paper solves', minutes: 5,
  render(el, api) {
    el.append(api.make('div', 'pending', 'Missing here: the reading from the introduction and Figure 1 of the paper. The PDF file is needed.'));
    api.html(el, '<p>Models grow faster than the memory of a single GPU. The paper asks how to combine several kinds of parallelism so that training on thousands of GPUs is efficient.</p>');
    Talk.discuss(el, api, { q: 'You have a model that does not fit on one GPU, and a thousand free GPUs. What is the first thing you would try to split?', a: ['Ideas from home', 'The examples, the layers, or the weights of each layer.'], b: ['What to ask about each idea', 'Does it solve the memory problem? How much communication does it need? Is anyone waiting?'] });
    Talk.then(el, api, 'Before we combine them, we return to each method on its own, this time in depth.');
  },
});
