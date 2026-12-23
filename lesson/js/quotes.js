// ציטוטים לאתר השיעור, מילה במילה מהמאמר. לא לערוך את הנוסח.
window.QUOTES = Object.assign(window.QUOTES || {}, {
 "u1": {
  "src": "From the paper · §1, p. 2",
  "html": "<p>Users can thus train their large models using various techniques, each with different tradeoffs. Moreover, these techniques can be <mark class=\"y\">combined</mark>. However, combining these techniques leads to <mark class=\"r\">non-trivial interactions</mark>, which need to be reasoned through carefully for good performance. In this paper, we address the following question:</p><p>How should parallelism techniques be <mark class=\"b\">combined to maximize the training throughput</mark> of large models given a batch size while <mark class=\"g\">retaining strict optimizer semantics</mark>?</p>",
  "legend": "Yellow = the idea. Red = why it is a research question: every choice changes the others. Blue = the goal. Green = the condition."
 },
 "u2": {
  "src": "From the paper · §2.3, p. 4",
  "html": "<p>This approach splits GEMMs in the MLP and self-attention blocks across GPUs while requiring only <mark class=\"y\">two all-reduce operations in the forward pass</mark> (g operator) and <mark class=\"y\">two all-reduces in the backward pass</mark> (f operator).</p>",
  "legend": "Yellow = four operations in every layer, for every microbatch."
 },
 "u2b": {
  "src": "From the paper · §3.3.2",
  "html": "<p>With tensor model parallelism, all-reduce communication needs to be performed <mark class=\"r\">for every microbatch</mark>. This can be expensive across multi-GPU servers. On the other hand, data parallelism only needs to perform expensive all-reduce communication <mark class=\"g\">once per batch</mark>.</p>",
  "legend": "Red = communication that happens all the time. Green = communication that happens once."
 },
 "u0": {
  "src": "Reading · 3 minutes · §1, p. 1",
  "html": "<p>Training such models, however, is challenging for two reasons: (a) it is <mark class=\"r\">no longer possible to fit the parameters</mark> of these models in the main memory of even the largest GPU (NVIDIA recently released 80GB-A100 cards), and (b) even if we are able to fit the model in a single GPU (e.g., by swapping parameters between host and device memory [38]), the high number of compute operations required can result in unrealistically long training times (e.g., training GPT-3 with 175 billion parameters [11] would require <mark class=\"r\">approximately 288 years</mark> with a single V100 NVIDIA GPU). This calls for parallelism.</p><p>[…]</p><p>Larger models need to be split across multiple multi-GPU servers, which leads to two problems: (a) the all-reduce communication required for tensor parallelism needs to go through inter-server links, which are <mark class=\"y\">slower than the high-bandwidth NVLink</mark> [9] available within a multi-GPU server, and (b) a high degree of model parallelism can create <mark class=\"y\">small matrix multiplications</mark> (GEMMs), potentially decreasing GPU utilization.</p>",
  "legend": "Red = the two reasons one GPU is not enough: memory and time. Yellow = why splitting is not free."
 },
 "u0q": {
  "src": "The research question · §1, p. 2",
  "html": "<p>How should parallelism techniques be <mark class=\"b\">combined to maximize the training throughput</mark> of large models given a batch size while <mark class=\"g\">retaining strict optimizer semantics</mark>?</p>",
  "legend": "Blue = the goal. Green = the condition: the result must match ordinary training, with no old weights along the way."
 },
 "u3a": {
  "src": "Short quote · §2.2, p. 3",
  "html": "<p>Specifically, naive pipelining can lead to an input <mark class=\"r\">seeing weight updates</mark> in the backward pass not seen in the forward pass. To retain strict optimizer semantics exactly, we introduce <mark class=\"y\">periodic pipeline flushes</mark> so that optimizer steps are synchronized across devices. At the start and end of every batch, devices are idle. We call this idle time the <mark class=\"y\">pipeline bubble</mark>, and want to make it as small as possible.</p>",
  "legend": "You know this from home. It is here only to connect the bubble to the flush."
 },
 "u3b": {
  "src": "Short quote · §2.2.1, pp. 3–4",
  "html": "<p>GPipe [20] proposes a schedule where the forward passes for all microbatches in a batch are first executed, followed by backward passes for all microbatches (shown in Figure 3). […] In this schedule, the <mark class=\"y\">pipeline bubble consists of p − 1 forward passes</mark> at the start of a batch, and p − 1 backward passes at the end. The total amount of time spent in the pipeline bubble is then t<sub>pb</sub> = (p − 1)·(t<sub>f</sub> + t<sub>b</sub>). The ideal processing time for the batch is t<sub>id</sub> = m·(t<sub>f</sub> + t<sub>b</sub>). Therefore, the fraction of ideal computation time spent in the pipeline bubble is:</p><p>&nbsp;&nbsp;&nbsp;Bubble time fraction (pipeline bubble size) = t<sub>pb</sub> / t<sub>id</sub> = (p − 1) / m.</p><p>For the bubble time fraction to be small, we thus need m ≫ p. However, for such large m, this approach has a <mark class=\"r\">high memory footprint</mark> as it requires <mark class=\"r\">stashed intermediate activations</mark> […] to be kept in memory for all m microbatches through the lifetime of a training iteration.</p>",
  "legend": "Yellow = what the bubble is made of. Red = the problem with GPipe: a smaller bubble needs a large m, and a large m costs memory."
 },
 "u3c": {
  "src": "Reading · 4 minutes · §2.2.1, p. 4",
  "html": "<p>Instead, we use the PipeDream-Flush schedule [30]. In this schedule, we first enter a warm-up phase where workers perform differing numbers of forward passes as shown in Figure 4 (top). This schedule <mark class=\"g\">limits the number of in-flight microbatches</mark> (the number of microbatches for which the backward pass is outstanding and activations need to be maintained) <mark class=\"g\">to the depth of the pipeline</mark>, instead of the number of microbatches in a batch. After the warm-up phase, each worker then enters a steady state, where workers perform <mark class=\"y\">one forward pass followed by one backward pass</mark> (1F1B for short). Finally, at the end of a batch, we complete backward passes for all remaining in-flight microbatches. <mark class=\"b\">The time spent in the bubble is the same for this new schedule</mark>, but the number of outstanding forward passes is at most the number of pipeline stages for the PipeDream-Flush schedule. As a result, this schedule requires activations to be stashed for p or fewer microbatches (compared to m microbatches for the GPipe schedule). Consequently, when m ≫ p, PipeDream-Flush is <mark class=\"g\">much more memory-efficient than GPipe</mark>.</p>",
  "legend": "Green = what 1F1B gains: memory. Yellow = what 1F1B is. Blue = what it does not change: the bubble."
 },
 "u4a": {
  "src": "Reading · 4 minutes · §2.2.2, p. 4",
  "html": "<p>To reduce the size of the pipeline bubble, each device can perform computation for multiple <mark class=\"y\">subsets of layers (called a model chunk)</mark>, instead of a single contiguous set of layers. For example, if each device had 4 layers before (i.e., device 1 had layers 1 − 4, device 2 had layers 5 − 8, and so on), we could have each device perform computation for two model chunks (each with 2 layers), i.e., device 1 has layers 1, 2, 9, 10; device 2 has layers 3, 4, 11, 12; and so on. With this scheme, each device in the pipeline is assigned multiple pipeline stages (each pipeline stage has less computation compared to before).</p><p>[…] This new schedule is shown in Figure 4, and requires the number of microbatches in a batch to be an <mark class=\"r\">integer multiple of the degree of pipeline parallelism</mark> (number of devices in the pipeline).</p><p>[…]</p><p>As shown in Figure 4, the pipeline flush for the same batch size happens sooner in the new schedule. If each device has v stages (or model chunks), then the forward and backward time for a microbatch for each stage or chunk will now be t<sub>f</sub>/v and t<sub>b</sub>/v. […]</p><p>&nbsp;&nbsp;&nbsp;Bubble time fraction (pipeline bubble size) = (1/v) · (p − 1)/m.</p><p>This means that the new schedule <mark class=\"g\">reduces the bubble time by v</mark>. This reduced pipeline bubble size, however, <mark class=\"r\">does not come for free</mark>: this schedule requires extra communication. Quantitatively, the amount of <mark class=\"r\">communication also increases by v</mark>.</p>",
  "legend": "Yellow = the idea. Green = the gain. Red = the price and the constraint."
 },
 "u4b": {
  "src": "Short quote · §4.1, p. 7",
  "html": "<p>However, we can leverage the fact that we use both tensor model parallelism and pipeline model parallelism to reduce the overhead of cross-node communication. In particular, we note that the output of each transformer layer is <mark class=\"y\">replicated</mark> (after g in MLP block, see Figure 5a) across the tensor-parallel ranks. As a result, ranks in two consecutive pipeline stages that are performing tensor model parallelism send and receive the <mark class=\"y\">exact same set of tensors</mark> (Figure 9a).</p><p>For large enough models, we use a tensor-model-parallel size of 8. This means we are <mark class=\"r\">sending the same set of tensors 8 times</mark> between corresponding GPUs on adjacent multi-GPU servers. To reduce this redundancy, we can instead <mark class=\"g\">split the tensor on the send side</mark> into equal-sized chunks, and then only send one chunk to the corresponding rank on the next node using the rank’s own InfiniBand card […]. Then, on the receive side, we can perform an <mark class=\"g\">all-gather over NVLink</mark>, which is much faster than the InfiniBand interconnect, to re-materialize the full tensor. […] This optimization helps better leverage the multiple IB cards on the DGX A100 servers, and <mark class=\"b\">makes more communication-intensive schedules such as the interleaved one feasible</mark>.</p>",
  "legend": "Yellow = the condition (the output is replicated because of TP). Red = the waste. Green = the solution. Blue = why it matters for interleaving."
 },
 "u4c": {
  "src": "Short quote · §4.2, p. 7",
  "html": "<p>First, we changed the data layout in the transformer layer to <mark class=\"y\">avoid memory-intensive transpose operations</mark>, and to enable the use of strided batched GEMM kernels. […] Second, we generated <mark class=\"y\">fused kernels</mark> for a sequence of element-wise operations (bias + GeLU and bias + dropout + add) using PyTorch JIT [10]. Third, we created <mark class=\"y\">two custom kernels</mark> to enable the fusion of scale, mask, and softmax (reduction) operations […].</p>",
  "legend": ""
 }
});
