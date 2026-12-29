// אחראי: Claude. מילון ההכנה (לפי נבו, 29.12.2026): רק מה שנלמד בבית. בלי נוסחת הבועה ובלי שמות של פעולות תקשורת חוץ מ-all-reduce (AGENTS.md).
// המילון של האתר: כפתור Dictionary בראש העמוד, ובועה כשמרחפים מעל מונח בטקסט (js/book.js). גם glossary.html נבנה מכאן.
globalThis.GLOSSARY = {
 "title": "Dictionary: home preparation",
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
     "html": "Time when GPUs in a pipeline wait. It happens at the start and at the end of every batch.",
     "also": [
      "pipeline bubble"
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
  }
 ]
};
if (typeof module !== 'undefined') module.exports = globalThis.GLOSSARY;
