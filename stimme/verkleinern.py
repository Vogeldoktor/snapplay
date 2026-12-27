# Gewichte als int8 je Kanal speichern (Cast + Mul, beim Laden wieder zu float32 gefaltet)
import sys, os, numpy as np, onnx
from onnx import numpy_helper as nh, helper as oh, TensorProto as TP
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
for f in ['duration_predictor','text_encoder','vector_estimator','vocoder']:
    m = onnx.load(f'{src}/{f}.onnx'); g = m.graph; use = {}
    for n in g.node:
        for k, i in enumerate(n.input): use.setdefault(i, []).append((n.op_type, k))
    keep, new = [], []
    for t in g.initializer:
        a = nh.to_array(t); u = use.get(t.name, [])
        if a.dtype != np.float32 or a.size < 4096 or a.ndim < 2 or not u or any(o not in ('Conv','MatMul','Gemm','Gather') for o, _ in u): keep.append(t); continue
        ax = a.ndim - 1 if u[0][0] == 'MatMul' else 0
        red = tuple(i for i in range(a.ndim) if i != ax); s = np.maximum(np.abs(a).max(red, keepdims=True), 1e-8) / 127
        q = np.clip(np.round(a / s), -127, 127).astype(np.int8)
        keep += [nh.from_array(q, t.name + '_q'), nh.from_array(s.astype(np.float32), t.name + '_s')]
        new += [oh.make_node('Cast', [t.name + '_q'], [t.name + '_f'], to=TP.FLOAT), oh.make_node('Mul', [t.name + '_f', t.name + '_s'], [t.name])]
    del g.initializer[:]; g.initializer.extend(keep); nodes = new + list(g.node); del g.node[:]; g.node.extend(nodes)
    onnx.save(m, f'{dst}/{f}.onnx'); print(f, os.path.getsize(f'{dst}/{f}.onnx') // 1000, 'kB', len(new) // 2)
