"""Teaches the recogniser. python3 training/train.py <examples, comma separated> <examples to test on> [weights file to write]

One small layer of 128 cells between 450 numbers about the ink and one yes-or-no answer per letter, number and shape.
Needs numpy and torch. The app itself needs neither: src/recogniser.js does the same sums in plain JavaScript.
"""
import base64
import sys

import numpy as np
import torch
import torch.nn as nn

FEATURES, ITEMS, HIDDEN, EPOCHS, BATCH = 450, 70, 128, 14, 512


def load(names):
    x = np.concatenate([np.fromfile(f"{n}.x", dtype="<f4").reshape(-1, FEATURES) for n in names.split(",")])
    y = np.concatenate([np.fromfile(f"{n}.y", dtype=np.uint8).reshape(-1, ITEMS) for n in names.split(",")])
    counts = (y < 2).astype(np.float32)  # 255 means "don't ask"
    return torch.from_numpy(x), torch.from_numpy(y * counts), torch.from_numpy(counts)


torch.manual_seed(1)
x, y, counts = load(sys.argv[1])
net = nn.Sequential(nn.Linear(FEATURES, HIDDEN), nn.ReLU(), nn.Dropout(0.1), nn.Linear(HIDDEN, ITEMS))
steps = EPOCHS * (len(x) // BATCH)
optimiser = torch.optim.AdamW(net.parameters(), lr=3e-3, weight_decay=2e-3)
schedule = torch.optim.lr_scheduler.OneCycleLR(optimiser, 3e-3, total_steps=steps + 1)
# Being fair matters more than being strict: refusing a good letter costs six times as much.
loss = nn.BCEWithLogitsLoss(reduction="none", pos_weight=torch.full((ITEMS,), 6.0))
for _ in range(EPOCHS):
    order = torch.randperm(len(x))
    for i in range(0, len(x) - BATCH + 1, BATCH):
        pick = order[i : i + BATCH]
        optimiser.zero_grad()
        ((loss(net(x[pick]), y[pick]) * counts[pick]).sum() / BATCH).backward()
        optimiser.step()
        schedule.step()

net.eval()
x, y, counts = load(sys.argv[2])
with torch.no_grad():
    score = net(x)
right, wrong = y == 1, (y == 0) & (counts == 1)
print(f"fair ones refused {100 * (score[right] < -1).float().mean():.1f}%, wrong ones accepted {100 * (score[wrong] >= -1).float().mean():.2f}%")

if len(sys.argv) > 3:
    packed = b""
    for layer in (net[0], net[3]):
        weight, bias = layer.weight.detach().numpy(), layer.bias.detach().numpy()
        scale = np.abs(weight).max(axis=1) / 127
        packed += scale.astype("<f4").tobytes() + bias.astype("<f4").tobytes() + np.round(weight / scale[:, None]).astype(np.int8).tobytes()
    with open(sys.argv[3], "w") as f:
        f.write("// Made by training/train.py. 68 KB of whole numbers: the recogniser's memory of what letters look like.\n")
        f.write(f"export default '{base64.b64encode(packed).decode()}';\n")
