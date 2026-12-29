// אחראי: Claude. מילון השיעור (לפי נבו, 29.12.2026): מילון ההכנה, ועוד האותיות של המאמר, לוחות הזמנים והתקשורת, בשמות של המאמר.
// המילון של האתר: כפתור Dictionary בראש העמוד, ובועה כשמרחפים מעל מונח בטקסט (js/book.js). גם glossary.html נבנה מכאן.
globalThis.GLOSSARY = {
 "title": "Dictionary: the class",
 "sections": [
  {
   "id": "basics",
   "name": "Training basics",
   "items": [
    {
     "term": "weights (parameters)",
     "html": "The numbers the model learns. GPT-3 has 175 billion of them."
    },
    {
     "term": "layer",
     "html": "One part of the model. The input goes through the layers one after another."
    },
    {
     "term": "transformer block",
     "html": "The layer that language models repeat many times: attention, then an MLP."
    },
    {
     "term": "attention",
     "html": "The part of the block where each word takes information from the other words. It is made of heads that work side by side."
    },
    {
     "term": "MLP",
     "html": "The second part of the block: two matrix multiplications, A and then B, with GeLU between them."
    },
    {
     "term": "GeLU",
     "html": "A function that is not linear. It is applied to every number on its own."
    },
    {
     "term": "token",
     "html": "One piece of the text, about one word. Each token is a row of numbers."
    },
    {
     "term": "head",
     "html": "One group of columns of Q, K and V in attention. Each head does its own attention. GPT-3 has 96 heads."
    },
    {
     "term": "query, key, value (Q, K, V)",
     "html": "Three tables made from the input by three weight matrices. The queries are compared with the keys, and the result decides how much of each value a word takes."
    },
    {
     "term": "softmax",
     "html": "Turns a row of scores into shares that are positive and add up to 1."
    },
    {
     "term": "normalization",
     "html": "Shifts and scales the numbers of each word, so that their mean is 0 and their spread is 1."
    },
    {
     "term": "residual connection",
     "html": "The input of a part is added back to its output."
    },
    {
     "term": "learning rate",
     "html": "A small number that sets the size of each update: the weights become W − learning rate · gradient."
    },
    {
     "term": "forward pass",
     "html": "Computing the output of the model from the input."
    },
    {
     "term": "backward pass",
     "html": "Going back through the layers to compute the gradients."
    },
    {
     "term": "gradient",
     "html": "For each weight: in which direction to change it, and by how much, to make the error smaller."
    },
    {
     "term": "optimizer, update",
     "html": "The step that changes the weights using the gradients. It happens once per batch."
    },
    {
     "term": "activations",
     "html": "Intermediate results of the forward pass. They are kept until the backward pass needs them."
    },
    {
     "term": "example",
     "html": "One input to train on, for example one sentence."
    },
    {
     "term": "batch",
     "html": "The examples of one training step. The weights are updated once per batch."
    },
    {
     "term": "microbatch",
     "html": "A small part of a batch. A pipeline sends the batch through in microbatches."
    }
   ]
  },
  {
   "id": "hardware",
   "name": "GPUs and servers",
   "items": [
    {
     "term": "GPU (worker, device)",
     "html": "One processor that runs part of the training. In the paper each GPU has 80 GB of memory."
    },
    {
     "term": "server (node)",
     "html": "One computer with several GPUs. In the paper each server has 8 GPUs."
    },
    {
     "term": "links",
     "html": "GPUs inside one server talk over fast links. GPUs in different servers talk over a slower network."
    },
    {
     "term": "NVLink",
     "html": "The fast link between GPUs inside one server."
    },
    {
     "term": "InfiniBand",
     "html": "The network between servers. It is slower than NVLink."
    },
    {
     "term": "communication",
     "html": "Data that GPUs send to each other. While they wait for it, they do not compute."
    }
   ]
  },
  {
   "id": "dp",
   "name": "Data parallelism (DP)",
   "items": [
    {
     "term": "data parallelism",
     "html": "Split the examples. Every GPU holds a full copy of the model and gets different examples of the batch.",
     "also": [
      "data-parallel"
     ]
    },
    {
     "term": "full model (copy)",
     "html": "All the layers and all the weights of the model, on one GPU."
    },
    {
     "term": "all-reduce",
     "html": "All the GPUs in a group send their numbers, and each one gets back the same result, for example the average. In DP it averages the gradients once per batch."
    }
   ]
  },
  {
   "id": "pp",
   "name": "Pipeline parallelism (PP)",
   "items": [
    {
     "term": "pipeline parallelism",
     "html": "Split the layers. The first GPU holds the first layers, the next GPU holds the next layers, and so on.",
     "also": [
      "pipeline model parallelism",
      "pipeline-parallel"
     ]
    },
    {
     "term": "pipeline stage",
     "html": "A run of layers that sits on one GPU, or on a group of GPUs."
    },
    {
     "term": "microbatches in a pipeline",
     "html": "The batch flows through the stages in small pieces, like an assembly line. Each GPU passes its output to the next one."
    },
    {
     "term": "bubble",
     "html": "Time when GPUs in a pipeline wait. It happens at the start and at the end of every batch. Its size, compared with the working time, is (p − 1)/m.",
     "also": [
      "pipeline bubble"
     ]
    },
    {
     "term": "flush",
     "html": "Finishing all the microbatches of a batch before the weights are updated. It keeps training exact, and it causes the bubble.",
     "also": [
      "pipeline flush"
     ]
    }
   ]
  },
  {
   "id": "tp",
   "name": "Tensor parallelism (TP)",
   "items": [
    {
     "term": "tensor parallelism",
     "html": "Split each layer from the inside. Every GPU holds a part of the weights of every layer, and all of them work on the same examples.",
     "also": [
      "tensor model parallelism",
      "tensor-parallel"
     ]
    },
    {
     "term": "cut by columns, cut by rows",
     "html": "Two ways to split a weight matrix. In the MLP, A is cut by columns and B by rows, so GeLU can run on each part alone."
    },
    {
     "term": "partial result",
     "html": "What one GPU computes from its part of a layer. The parts are added together at the end of attention and at the end of the MLP."
    }
   ]
  },
  {
   "id": "together",
   "name": "All three together",
   "items": [
    {
     "term": "PTD-P",
     "html": "The name the paper gives to using pipeline, tensor and data parallelism together."
    }
   ]
  },
  {
   "id": "letters",
   "name": "The letters",
   "items": [
    {
     "term": "n",
     "html": "The total number of GPUs. n = p · t · d."
    },
    {
     "term": "p",
     "html": "Pipeline-parallel size: the number of pipeline stages."
    },
    {
     "term": "t",
     "html": "Tensor-parallel size: the number of GPUs that share each layer."
    },
    {
     "term": "d",
     "html": "Data-parallel size: the number of copies of the model."
    },
    {
     "term": "M = t · p",
     "html": "Model-parallel size: the number of GPUs that hold one copy of the model together."
    },
    {
     "term": "g",
     "html": "The number of GPUs in one server. 8 in the paper."
    },
    {
     "term": "B",
     "html": "The batch size: the examples of one training step, for all the copies together."
    },
    {
     "term": "b",
     "html": "The microbatch size: the examples in one microbatch."
    },
    {
     "term": "b′ = B/b",
     "html": "The number of microbatches in the whole batch."
    },
    {
     "term": "m",
     "html": "The number of microbatches in one pipeline. m = b′/d."
    },
    {
     "term": "v",
     "html": "The number of model chunks on each GPU, in the interleaved schedule."
    },
    {
     "term": "l",
     "html": "The number of layers in the model."
    },
    {
     "term": "h",
     "html": "The hidden size: the length of the vector that represents each token."
    },
    {
     "term": "s",
     "html": "The sequence length: the number of tokens in one example."
    },
    {
     "term": "t<sub>f</sub>, t<sub>b</sub>",
     "html": "The time of the forward pass and of the backward pass of one microbatch."
    },
    {
     "term": "t<sub>pb</sub>, t<sub>id</sub>",
     "html": "The time spent in the bubble, and the ideal working time of one batch."
    }
   ]
  },
  {
   "id": "schedules",
   "name": "Pipeline schedules",
   "items": [
    {
     "term": "GPipe",
     "html": "A schedule that runs all the forward passes of a batch first, and then all the backward passes. It stores the activations of all m microbatches."
    },
    {
     "term": "1F1B (PipeDream-Flush)",
     "html": "A schedule that starts each backward pass as soon as it can, and then alternates: one forward, one backward. The bubble is the same as in GPipe, but each GPU stores at most p microbatches.",
     "also": [
      "1F1B",
      "PipeDream-Flush"
     ]
    },
    {
     "term": "warm-up, steady state, end",
     "html": "The three phases of 1F1B: first some forward passes, then one forward and one backward in turn, and at the end the remaining backward passes."
    },
    {
     "term": "interleaved schedule",
     "html": "Each GPU holds v smaller chunks of layers instead of one run. The bubble becomes v times smaller, and there is more communication.",
     "also": [
      "interleaved"
     ]
    },
    {
     "term": "model chunk",
     "html": "A short run of layers. In the interleaved schedule each GPU holds several chunks from different places in the model."
    },
    {
     "term": "activation recomputation",
     "html": "Throwing away activations after the forward pass and computing them again in the backward pass. It saves memory and costs compute."
    }
   ]
  },
  {
   "id": "comm",
   "name": "Communication",
   "items": [
    {
     "term": "point-to-point",
     "html": "One GPU sends to one other GPU. It is not a collective: only two GPUs take part. In the libraries it is called send/recv. PP uses it between neighbouring stages.",
     "also": [
      "point-to-point communication",
      "send/recv"
     ]
    },
    {
     "term": "all-reduce in TP",
     "html": "The GPUs of one layer add their partial results. Two times in the forward pass and two in the backward pass of every layer, for every microbatch."
    },
    {
     "term": "all-reduce in DP",
     "html": "The copies average their gradients, once per batch."
    },
    {
     "term": "ring",
     "html": "A common way to run an all-reduce: the GPUs stand in a circle, and each one passes pieces to its neighbour."
    },
    {
     "term": "reduce-scatter",
     "html": "Every GPU has a partial sum of every piece. At the end, each GPU has the full sum of one piece. It is the first half of an all-reduce."
    },
    {
     "term": "all-gather",
     "html": "Every GPU has one piece, and at the end every GPU has all the pieces. It is the second half of an all-reduce."
    },
    {
     "term": "scatter",
     "html": "Split a tensor into equal pieces, one for each GPU. In the scatter/gather optimization each GPU keeps its own piece of the output, and nothing is sent in this step."
    },
    {
     "term": "scatter/gather optimization",
     "html": "Between pipeline stages, each GPU of a TP group sends only its own piece of the output, and the next stage puts the pieces back together over the fast links inside the server.",
     "also": [
      "scatter/gather"
     ]
    }
   ]
  },
  {
   "id": "results",
   "name": "Measuring results",
   "items": [
    {
     "term": "FLOP/s",
     "html": "Floating-point operations per second: how many calculations are done in one second. teraFLOP/s = 10<sup>12</sup>, petaFLOP/s = 10<sup>15</sup>."
    },
    {
     "term": "throughput",
     "html": "How much work is done in a unit of time. The paper measures it per GPU and for all the GPUs together."
    },
    {
     "term": "peak",
     "html": "The most a GPU can compute in theory. The paper reaches 52% of it for its largest model."
    }
   ]
  }
 ]
};
if (typeof module !== 'undefined') module.exports = globalThis.GLOSSARY;
