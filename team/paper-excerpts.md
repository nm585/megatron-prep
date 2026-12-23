# קטעי המאמר שכבר אצלנו

Narayanan et al., "Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM", SC '21.

אלה הקטעים שכבר מופיעים במערך השיעור, מילה במילה. ההדגשות הן הסימונים שלנו. הטקסט המלא של המאמר ייכנס כאן כשיהיה קובץ PDF.

## קטע מהמאמר · §2.1, עמ׳ 2

With data parallelism [25, 43], **each worker has a copy of the full model**, the input dataset is sharded, and workers **aggregate their gradients** periodically to ensure that all workers see a consistent version of the weights. For large models which do not fit on a single worker, data parallelism can be used **on smaller model shards**.

## קטע מהמאמר · §2.2, עמ׳ 2–3

With pipeline parallelism, **the layers of a model are sharded across multiple devices**. When used on models with the same transformer block repeated, each device can be assigned an equal number of transformer layers.

[…]

A batch is split into smaller **microbatches**; execution is then pipelined across microbatches.

[…]

Specifically, naive pipelining can lead to an input **seeing weight updates** in the backward pass not seen in the forward pass. To retain strict optimizer semantics exactly, we introduce **periodic pipeline flushes** so that optimizer steps are synchronized across devices. At the start and end of every batch, devices are idle. We call this idle time the **pipeline bubble**, and want to make it as small as possible. Asynchronous and bounded-staleness approaches such as PipeMare, PipeDream, and PipeDream-2BW [23, 29, 30, 45] do away with flushes completely, but relax weight update semantics. We defer consideration of such schemes to future work.

## קטע מהמאמר · §2.3, עמ׳ 4

With tensor model parallelism, **individual layers of the model are partitioned** over multiple devices. In this paper, we use the particular partitioning strategy used by Megatron [40] for transformer layers, the bedrock of language models. We can apply similar ideas to other types of models, like CNNs, as well. We briefly outline this strategy, illustrated in Figure 5, below.

A transformer layer consists of a self-attention block followed by a two-layer multi-layer perceptron (MLP). Further details of the transformer layer can be found in Vaswani et al [42].

The MLP block consists of two GEMMs and a GeLU non-linearity:
   Y = GeLU(XA).    Z = Dropout(YB).

We can split A along its columns A = [A_1, A_2]. This partitioning allows the GeLU non-linearity to be independently applied to the output of each partitioned GEMM:
   [Y_1, Y_2] = [GeLU(XA_1), GeLU(XA_2)].

This is advantageous as it **removes the need for synchronization** (needed if A is split along its rows **since GeLU is non-linear**).

The rows of the second weight matrix B can then be split along its rows to **remove the need for any communication** between the GEMMs (shown in Figure 5a), as shown below:
   B = [B_1; B_2],   Y = [Y_1, Y_2].

The output of the second GEMM is then **reduced across the GPUs** before the dropout layer.

We exploit the **inherent parallelism in the multi-head attention** operation to partition the self-attention block (shown in Figure 5b). The key (K), query (Q), and value (V) matrices can be partitioned in a column-parallel fashion. The output linear layer can then directly operate on the partitioned output of the attention operation (weight matrix partitioned across rows).

This approach splits GEMMs in the MLP and self-attention blocks across GPUs while requiring only **two all-reduce operations in the forward pass** (g operator) and **two all-reduces in the backward pass** (f operator). We implemented f and g in a few lines of code.

## ציטוט לשקף · §2.2, עמ׳ 3

Specifically, naive pipelining can lead to an input **seeing weight updates** in the backward pass not seen in the forward pass. To retain strict optimizer semantics exactly, we introduce **periodic pipeline flushes** so that optimizer steps are synchronized across devices. At the start and end of every batch, devices are idle. We call this idle time the **pipeline bubble**, and want to make it as small as possible.

## ציטוט לשקף · §2.2.1, עמ׳ 3–4

GPipe [20] proposes a schedule where the forward passes for all microbatches in a batch are first executed, followed by backward passes for all microbatches (shown in Figure 3). […] In this schedule, the **pipeline bubble consists of p − 1 forward passes** at the start of a batch, and p − 1 backward passes at the end. The total amount of time spent in the pipeline bubble is then t_pb = (p − 1)·(t_f + t_b). The ideal processing time for the batch is t_id = m·(t_f + t_b). Therefore, the fraction of ideal computation time spent in the pipeline bubble is:

   Bubble time fraction (pipeline bubble size) = t_pb / t_id = (p − 1) / m.

For the bubble time fraction to be small, we thus need m ≫ p. However, for such large m, this approach has a **high memory footprint** as it requires **stashed intermediate activations** […] to be kept in memory for all m microbatches through the lifetime of a training iteration.

## קטע קריאה · 4 דקות · §2.2.1, עמ׳ 4

Instead, we use the PipeDream-Flush schedule [30]. In this schedule, we first enter a warm-up phase where workers perform differing numbers of forward passes as shown in Figure 4 (top). This schedule **limits the number of in-flight microbatches** (the number of microbatches for which the backward pass is outstanding and activations need to be maintained) **to the depth of the pipeline**, instead of the number of microbatches in a batch. After the warm-up phase, each worker then enters a steady state, where workers perform **one forward pass followed by one backward pass** (1F1B for short). Finally, at the end of a batch, we complete backward passes for all remaining in-flight microbatches. **The time spent in the bubble is the same for this new schedule**, but the number of outstanding forward passes is at most the number of pipeline stages for the PipeDream-Flush schedule. As a result, this schedule requires activations to be stashed for p or fewer microbatches (compared to m microbatches for the GPipe schedule). Consequently, when m ≫ p, PipeDream-Flush is **much more memory-efficient than GPipe**.

## קטע קריאה · 4 דקות · §2.2.2, עמ׳ 4

To reduce the size of the pipeline bubble, each device can perform computation for multiple **subsets of layers (called a model chunk)**, instead of a single contiguous set of layers. For example, if each device had 4 layers before (i.e., device 1 had layers 1 − 4, device 2 had layers 5 − 8, and so on), we could have each device perform computation for two model chunks (each with 2 layers), i.e., device 1 has layers 1, 2, 9, 10; device 2 has layers 3, 4, 11, 12; and so on. With this scheme, each device in the pipeline is assigned multiple pipeline stages (each pipeline stage has less computation compared to before).

[…] This new schedule is shown in Figure 4, and requires the number of microbatches in a batch to be an **integer multiple of the degree of pipeline parallelism** (number of devices in the pipeline).

As shown in Figure 4, the pipeline flush for the same batch size happens sooner in the new schedule. If each device has v stages (or model chunks), then the forward and backward time for a microbatch for each stage or chunk will now be t_f/v and t_b/v. […]

   Bubble time fraction (pipeline bubble size) = (1/v) · (p − 1)/m.

This means that the new schedule **reduces the bubble time by v**. This reduced pipeline bubble size, however, **does not come for free**: this schedule requires extra communication. Quantitatively, the amount of **communication also increases by v**.

## ציטוט לשקף · §4.1, עמ׳ 7

However, we can leverage the fact that we use both tensor model parallelism and pipeline model parallelism to reduce the overhead of cross-node communication. In particular, we note that the output of each transformer layer is **replicated** (after g in MLP block, see Figure 5a) across the tensor-parallel ranks. As a result, ranks in two consecutive pipeline stages that are performing tensor model parallelism send and receive the **exact same set of tensors** (Figure 9a).

For large enough models, we use a tensor-model-parallel size of 8. This means we are **sending the same set of tensors 8 times** between corresponding GPUs on adjacent multi-GPU servers. To reduce this redundancy, we can instead **split the tensor on the send side** into equal-sized chunks, and then only send one chunk to the corresponding rank on the next node using the rank’s own InfiniBand card […]. Then, on the receive side, we can perform an **all-gather over NVLink**, which is much faster than the InfiniBand interconnect, to re-materialize the full tensor. […] This optimization helps better leverage the multiple IB cards on the DGX A100 servers, and **makes more communication-intensive schedules such as the interleaved one feasible**.

## ציטוט לשקף · §4.2, עמ׳ 7

First, we changed the data layout in the transformer layer to **avoid memory-intensive transpose operations**, and to enable the use of strided batched GEMM kernels. […] Second, we generated **fused kernels** for a sequence of element-wise operations (bias + GeLU and bias + dropout + add) using PyTorch JIT [10]. Third, we created **two custom kernels** to enable the fusion of scale, mask, and softmax (reduction) operations […].
